# Stripe Connect Functions Deployment

## Prerequisites

1. **Firebase CLI**: Install and authenticate
   ```bash
   npm install -g firebase-tools
   firebase login
   ```

2. **Stripe Account**: Get your API keys from [Stripe Dashboard](https://dashboard.stripe.com/apikeys)

3. **Firebase Project**: Initialize if not already done
   ```bash
   firebase init functions
   ```

## Configuration

Set the required environment variables:

```bash
firebase functions:config:set stripe.secret=sk_test_xxx
firebase functions:config:set stripe.webhook_secret=whsec_xxx
firebase functions:config:set app.url=http://localhost:3000
```

**Replace with your actual values:**
- `stripe.secret`: Your Stripe secret key (starts with `sk_test_` or `sk_live_`)
- `stripe.webhook_secret`: Webhook endpoint secret from Stripe Dashboard
- `app.url`: Your app's URL (use `http://localhost:3000` for development)

## Installation

1. **Install dependencies**:
   ```bash
   cd functions
   npm install
   ```

2. **Build TypeScript**:
   ```bash
   npm run build
   ```

## Deployment

1. **Deploy functions**:
   ```bash
   firebase deploy --only functions
   ```

2. **Verify deployment**:
   ```bash
   firebase functions:list
   ```

## Webhook Setup

1. **Get webhook URL** after deployment:
   ```
   https://us-central1-YOUR_PROJECT.cloudfunctions.net/stripeWebhook
   ```

2. **Add webhook in Stripe Dashboard**:
   - Go to [Stripe Webhooks](https://dashboard.stripe.com/webhooks)
   - Click "Add endpoint"
   - Enter your webhook URL
   - Select events: `payment_intent.succeeded`, `payment_intent.payment_failed`
   - Copy the webhook secret and update config if needed

## Testing

1. **Test locally** (optional):
   ```bash
   firebase emulators:start --only functions
   ```

2. **Test webhook**:
   - Use Stripe CLI: `stripe listen --forward-to localhost:5001/YOUR_PROJECT/us-central1/stripeWebhook`
   - Or test with Stripe Dashboard webhook tester

## Function Endpoints

After deployment, you'll have these endpoints:

- **`createStripeAccount`**: Callable function for creating Stripe Connect accounts
- **`createAccountLink`**: Callable function for onboarding links
- **`createPaymentIntent`**: Callable function for payment processing
- **`stripeWebhook`**: HTTP endpoint for Stripe webhooks

## Client Integration

The functions are callable from your React app:

```typescript
import { getFunctions, httpsCallable } from 'firebase/functions';

const functions = getFunctions();
const createStripeAccount = httpsCallable(functions, 'createStripeAccount');

// Call the function
const result = await createStripeAccount({ restaurantId: 'demo-diner' });
```

## Troubleshooting

1. **Config not found**: Ensure you've set the config variables
2. **Webhook signature fails**: Check webhook secret is correct
3. **Permission denied**: Verify authentication and restaurant ownership
4. **Build errors**: Check TypeScript compilation with `npm run build`

## Security Notes

- **Never expose** Stripe secret keys in client code
- **Always verify** webhook signatures
- **Validate** all input data
- **Check authentication** and authorization for all functions
