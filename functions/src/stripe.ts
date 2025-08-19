import Stripe from 'stripe';
import { getConfig } from './config';

let stripeInstance: Stripe | null = null;

export const initStripe = (): Stripe => {
  if (!stripeInstance) {
    const config = getConfig();
    stripeInstance = new Stripe(config.stripe.secret, {
      apiVersion: '2023-10-16', // Use latest stable API version
    });
  }
  return stripeInstance;
};

export const getStripe = (): Stripe => {
  return initStripe();
};

/**
 * Convert GBP amount to pence (Stripe uses smallest currency unit)
 * @param amount - Amount in GBP (e.g., 12.99)
 * @returns Amount in pence (e.g., 1299)
 */
export const toAmountInPence = (amount: number): number => {
  return Math.round(amount * 100);
};

/**
 * Convert pence back to GBP
 * @param pence - Amount in pence (e.g., 1299)
 * @returns Amount in GBP (e.g., 12.99)
 */
export const fromAmountInPence = (pence: number): number => {
  return pence / 100;
};

/**
 * Calculate application fee amount
 * @param amount - Total amount in pence
 * @param feeBps - Fee in basis points (e.g., 350 = 3.5%)
 * @param feeFlat - Flat fee in pence (optional)
 * @returns Application fee amount in pence
 */
export const calculateApplicationFee = (
  amount: number, 
  feeBps: number, 
  feeFlat: number = 0
): number => {
  const percentageFee = Math.round((amount * feeBps) / 10000);
  return Math.max(percentageFee + feeFlat, 0);
};
