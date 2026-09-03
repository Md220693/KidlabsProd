/**
 * Stripe publishable key only (pk_test_ / pk_live_).
 * Secret keys (sk_...) must NEVER go in this app — they live in Cloud Functions.
 *
 * Replace the value after you copy the Publishable key from Stripe Dashboard.
 */
export const STRIPE_PUBLISHABLE_KEY = 'pk_test_51LXklELPQPKNIunyMhOlODdf2x5fnKFIWieObURd3bNyvHZdoHze8YHbLfYBbNYPttVsjdZcZTHpLp3d6ZMLLXnD00jQbSTWWm';
export const STRIPE_MERCHANT_NAME = 'KidLabs';
export const STRIPE_FUNCTIONS_REGION = 'us-central1';
