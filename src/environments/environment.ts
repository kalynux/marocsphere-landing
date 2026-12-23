/**
 * Development settings (`ng serve`, `ng build --configuration development`).
 * Production replaces this file with environment.prod.ts (angular.json fileReplacements).
 *
 * Everything here ships to every visitor's browser: never put a secret in it.
 */
export const environment = {
  production: false,
  /** The API origin, without `/api`. The local stack of marocsphere-api listens on 8080. */
  apiUrl: 'http://localhost:8080',
  /** This site's origin: canonical links, sitemap, Open Graph. */
  siteUrl: 'http://localhost:4200',
  /** Where artisans and guides go after signing in (D-36). */
  partnerDashUrl: 'http://localhost:4300',
  /** Where staff go after signing in (D-36). */
  adminDashUrl: 'http://localhost:4400',
  /**
   * Stripe publishable key (`pk_test_…` / `pk_live_…`). Only read when the API answers a
   * payment with `provider: "stripe"`; the fake provider needs none. Empty until Stripe exists.
   */
  stripePublishableKey: '',
};
