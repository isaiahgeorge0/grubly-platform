import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { getStripe, toAmountInPence, calculateApplicationFee } from './stripe';
import { getConfig } from './config';

// Initialize Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();





/**
 * Create a Stripe Connect Standard account for a restaurant
 * Caller must be authenticated and own the restaurant
 */
export const createStripeAccount = functions.https.onCall(async (data, context) => {
  // Check authentication
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const { restaurantId } = data;
  if (!restaurantId) {
    throw new functions.https.HttpsError('invalid-argument', 'restaurantId is required');
  }

  try {
    // Verify restaurant ownership
    const restaurantDoc = await db.collection('restaurants').doc(restaurantId).get();
    if (!restaurantDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'Restaurant not found');
    }

    const restaurantData = restaurantDoc.data();
    if (restaurantData?.ownerUid !== context.auth.uid) {
      throw new functions.https.HttpsError('permission-denied', 'User does not own this restaurant');
    }

    // Check if restaurant already has a Stripe account
    if (restaurantData?.stripeAccountId) {
      return { stripeAccountId: restaurantData.stripeAccountId };
    }

    // Create Stripe Connect Standard account
    const stripe = getStripe();
    const account = await stripe.accounts.create({
      type: 'standard',
      country: 'GB',
      email: context.auth.token.email,
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
      business_profile: {
        mcc: '5814', // Fast food restaurants
        url: getConfig().app.url,
      },
    });

    // Update restaurant document
    await restaurantDoc.ref.update({
      stripeAccountId: account.id,
      stripeOnboarded: false,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { stripeAccountId: account.id };

  } catch (error) {
    console.error('Error creating Stripe account:', error);
    throw new functions.https.HttpsError('internal', 'Failed to create Stripe account');
  }
});

/**
 * Create an onboarding link for a restaurant's Stripe account
 * Caller must own the restaurant
 */
export const createAccountLink = functions.https.onCall(async (data, context) => {
  // Check authentication
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const { restaurantId } = data;
  if (!restaurantId) {
    throw new functions.https.HttpsError('invalid-argument', 'restaurantId is required');
  }

  try {
    // Verify restaurant ownership
    const restaurantDoc = await db.collection('restaurants').doc(restaurantId).get();
    if (!restaurantDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'Restaurant not found');
    }

    const restaurantData = restaurantDoc.data();
    if (restaurantData?.ownerUid !== context.auth.uid) {
      throw new functions.https.HttpsError('permission-denied', 'User does not own this restaurant');
    }

    if (!restaurantData?.stripeAccountId) {
      throw new functions.https.HttpsError('failed-precondition', 'Restaurant must have a Stripe account first');
    }

    // Create account link for onboarding
    const stripe = getStripe();
    const config = getConfig();
    
    const accountLink = await stripe.accountLinks.create({
      account: restaurantData.stripeAccountId,
      refresh_url: `${config.app.url}/restaurant/payouts`,
      return_url: `${config.app.url}/restaurant/payouts`,
      type: 'account_onboarding',
    });

    return { url: accountLink.url };

  } catch (error) {
    console.error('Error creating account link:', error);
    throw new functions.https.HttpsError('internal', 'Failed to create account link');
  }
});

/**
 * Create a PaymentIntent for customer checkout
 * Handles application fees and transfers to restaurant
 */
export const createPaymentIntent = functions.https.onCall(async (data, context) => {
  // Check authentication
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const { restaurantId, orderId, amount, currency = 'gbp' } = data;
  
  if (!restaurantId || !orderId || !amount) {
    throw new functions.https.HttpsError('invalid-argument', 'restaurantId, orderId, and amount are required');
  }

  if (currency !== 'gbp') {
    throw new functions.https.HttpsError('invalid-argument', 'Only GBP currency is supported');
  }

  try {
    // Load restaurant and order
    const [restaurantDoc, orderDoc] = await Promise.all([
      db.collection('restaurants').doc(restaurantId).get(),
      db.collection('orders').doc(orderId).get(),
    ]);

    if (!restaurantDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'Restaurant not found');
    }

    if (!orderDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'Order not found');
    }

    const restaurantData = restaurantDoc.data();
    const orderData = orderDoc.data();

    // Verify order belongs to customer
    if (orderData?.customerUid !== context.auth.uid) {
      throw new functions.https.HttpsError('permission-denied', 'User does not own this order');
    }

    // Check if restaurant has Stripe account
    if (!restaurantData?.stripeAccountId) {
      throw new functions.https.HttpsError('failed-precondition', 'Restaurant not set up for payments');
    }

    // Calculate application fee
    const amountInPence = toAmountInPence(amount);
    const feeBps = restaurantData?.defaultFeeBps || 350; // Default 3.5%
    const applicationFeeAmount = calculateApplicationFee(amountInPence, feeBps);

    // Create PaymentIntent
    const stripe = getStripe();
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInPence,
      currency: 'gbp',
      application_fee_amount: applicationFeeAmount,
      transfer_data: {
        destination: restaurantData.stripeAccountId,
      },
      metadata: {
        orderId,
        restaurantId,
        customerUid: context.auth.uid,
      },
      automatic_payment_methods: {
        enabled: true,
      },
    });

    // Update order with payment intent
    await orderDoc.ref.update({
      paymentIntentId: paymentIntent.id,
      paymentStatus: 'pending',
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { 
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    };

  } catch (error) {
    console.error('Error creating payment intent:', error);
    throw new functions.https.HttpsError('internal', 'Failed to create payment intent');
  }
});
