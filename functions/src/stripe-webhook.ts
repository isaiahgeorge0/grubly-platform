import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import Stripe from 'stripe';
import { getStripe } from './stripe';
import { getConfig } from './config';

// Initialize Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

/**
 * HTTP webhook handler for Stripe events
 * Uses functions.https.onRequest and verifies webhook signatures
 */
export const stripeWebhook = functions.https.onRequest(async (req, res) => {
  const config = getConfig();
  const stripe = getStripe();

  // Only allow POST requests
  if (req.method !== 'POST') {
    res.status(405).send('Method Not Allowed');
    return;
  }

  const sig = req.headers['stripe-signature'];
  if (!sig) {
    console.error('No Stripe signature found');
    res.status(400).send('No signature');
    return;
  }

  let event: Stripe.Event;

  try {
    // Verify webhook signature using req.rawBody
    event = stripe.webhooks.constructEvent(
      req.rawBody,
      sig,
      config.stripe.webhook_secret
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    res.status(400).send('Invalid signature');
    return;
  }

  // Log the received event type
  console.log('Received Stripe webhook event:', event.type);

  try {
    // Handle the event
    switch (event.type) {
      case 'payment_intent.succeeded':
        await handlePaymentIntentSucceeded(event.data.object as Stripe.PaymentIntent);
        break;
      
      case 'account.updated':
        await handleAccountUpdated(event.data.object as Stripe.Account);
        break;
      
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    // Return HTTP 200 for success
    res.status(200).json({ received: true });

  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(500).send('Webhook processing failed');
  }
});

/**
 * Handle successful payment
 * Update order status and create payment record
 */
async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  const { orderId, restaurantId } = paymentIntent.metadata;
  
  if (!orderId) {
    console.error('No orderId in payment intent metadata');
    return;
  }

  try {
    // Update order status
    await db.collection('orders').doc(orderId).update({
      status: 'accepted',
      paymentStatus: 'paid',
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // Create payment record
    const paymentData = {
      orderId,
      restaurantId,
      paymentIntentId: paymentIntent.id,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      applicationFeeAmount: paymentIntent.application_fee_amount,
      chargeId: paymentIntent.latest_charge as string,
      status: 'succeeded',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    await db.collection('payments').doc(orderId).set(paymentData);

    console.log(`Payment succeeded for order ${orderId}`);

  } catch (error) {
    console.error('Error updating order after successful payment:', error);
    throw error;
  }
}

/**
 * Handle account updates
 * Update restaurant onboarding status
 */
async function handleAccountUpdated(account: Stripe.Account) {
  try {
    // Find restaurant by Stripe account ID
    const restaurantsQuery = await db.collection('restaurants')
      .where('stripeAccountId', '==', account.id)
      .limit(1)
      .get();

    if (!restaurantsQuery.empty) {
      const restaurantDoc = restaurantsQuery.docs[0];
      
      // Update onboarding status based on account details_submitted
      const isOnboarded = account.details_submitted;
      
      await restaurantDoc.ref.update({
        stripeOnboarded: isOnboarded,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      console.log(`Restaurant ${restaurantDoc.id} onboarding status updated: ${isOnboarded}`);
    }

  } catch (error) {
    console.error('Error updating restaurant onboarding status:', error);
    throw error;
  }
}
