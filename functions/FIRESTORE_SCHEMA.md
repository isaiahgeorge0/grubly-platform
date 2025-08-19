# Firestore Schema Updates for Stripe Integration

## Restaurant Documents

Add the following fields to restaurant documents:

```typescript
interface Restaurant {
  // ... existing fields ...
  
  // Stripe Connect fields
  stripeAccountId?: string;        // Stripe Connect account ID
  stripeOnboarded: boolean;        // Whether onboarding is complete
  
  // Fee configuration
  defaultFeeBps: number;           // Default fee in basis points (e.g., 350 = 3.5%)
  
  // ... existing fields ...
}
```

## Order Documents

Add the following fields to order documents:

```typescript
interface Order {
  // ... existing fields ...
  
  // Payment fields
  paymentStatus: 'unpaid' | 'paid' | 'failed';
  paymentIntentId?: string;        // Stripe PaymentIntent ID
  amount: number;                  // Order total amount
  
  // ... existing fields ...
}
```

## New Collections

### Payments Collection

```typescript
interface Payment {
  orderId: string;
  restaurantId: string;
  paymentIntentId: string;
  amount: number;                  // Amount in pence
  currency: 'gbp';
  applicationFeeAmount: number;    // Platform fee in pence
  chargeId: string;                // Stripe charge ID
  status: 'succeeded' | 'failed';
  createdAt: Timestamp;
}
```

## Example Document Updates

### Restaurant Document
```javascript
{
  id: "demo-diner",
  ownerUid: "user123",
  name: "Demo Diner",
  // ... existing fields ...
  
  // New Stripe fields
  stripeAccountId: "acct_1234567890",
  stripeOnboarded: false,
  defaultFeeBps: 350,  // 3.5%
  
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

### Order Document
```javascript
{
  id: "order123",
  restaurantId: "demo-diner",
  customerUid: "customer456",
  // ... existing fields ...
  
  // New payment fields
  paymentStatus: "pending",
  paymentIntentId: "pi_1234567890",
  amount: 1299,  // £12.99 in pence
  
  status: "pending",
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

## Migration Notes

1. **Existing restaurants** will need to go through Stripe Connect onboarding
2. **Existing orders** should have `paymentStatus: 'unpaid'` by default
3. **Fee calculation** defaults to 3.5% if `defaultFeeBps` is not set
4. **Payment records** are created automatically via webhooks

## Security Rules Updates

The existing Firestore rules should work with these new fields, but consider adding:

```javascript
// Ensure payment fields are properly validated
match /orders/{orderId} {
  allow create: if isSignedIn() && 
    request.resource.data.customerUid == request.auth.uid &&
    request.resource.data.paymentStatus == 'unpaid';
}
```
