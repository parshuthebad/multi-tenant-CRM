import Stripe from 'stripe';
import { env } from './env';

export const isStripeConfigured =
  env.STRIPE_SECRET_KEY.startsWith('sk_') &&
  !env.STRIPE_SECRET_KEY.includes('replace_with') &&
  !env.STRIPE_SECRET_KEY.includes('placeholder');

export const stripe = new Stripe(env.STRIPE_SECRET_KEY, {
  timeout: 10000,
  maxNetworkRetries: 2,
});
