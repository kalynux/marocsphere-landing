/**
 * Production settings, baked into the image at build time (the Dockerfile checks the API host
 * is in the bundle). Changing a value here takes a new image, not a restart.
 *
 * Everything here ships to every visitor's browser: never put a secret in it.
 */
export const environment = {
  production: true,
  apiUrl: 'https://api.marocsphere.com',
  siteUrl: 'https://www.marocsphere.com',
  partnerDashUrl: 'https://partner.marocsphere.com',
  adminDashUrl: 'https://admin.marocsphere.com',
  /** Set to the live publishable key when the Stripe account exists (D-67). */
  stripePublishableKey: '',
};
