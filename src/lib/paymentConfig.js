// Single source of truth for whether the marketplace payout provider is live.
// Flip to true and set the matching secrets once Stripe Connect onboarding is connected.
export const PAYMENT_PROVIDER_CONFIGURED = false;
export const PAYMENT_PROVIDER_NAME = "Stripe Connect";