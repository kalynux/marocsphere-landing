import { Routes } from '@angular/router';
import { clientGuard, guestGuard } from '@core/auth/guards';

/**
 * Public pages are rendered on the server (app.routes.server.ts) so search engines and link
 * previews see them. The client area renders in the browser only: the session cookie belongs
 * to the API, and private pages must never be indexed.
 */
export const routes: Routes = [
  { path: '', loadComponent: () => import('@features/home/landing-page').then((m) => m.LandingPage) },
  {
    path: 'blogs/:slug',
    loadComponent: () => import('@features/blog/blog-article-page').then((m) => m.BlogArticlePage),
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('@features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'sign-up',
    canActivate: [guestGuard],
    loadComponent: () => import('@features/auth/sign-up/sign-up').then((m) => m.SignUp),
  },

  // Everything below shares one shell: the client cockpit for a signed-in client, the public
  // header for everyone else (shared/components/client-layout).
  {
    path: '',
    loadComponent: () => import('@shared/components/client-layout/client-layout').then((m) => m.ClientLayout),
    children: [
      // ── Public: the marketplace (D-25) ───────────────────────────────────
      {
        path: 'marketplace',
        loadComponent: () => import('@features/marketplace/marketplace').then((m) => m.Marketplace),
      },
      {
        path: 'products/:id',
        loadComponent: () => import('@features/product/product-details').then((m) => m.ProductDetails),
      },
      {
        path: 'experiences/:id',
        loadComponent: () => import('@features/experience/experience-page').then((m) => m.ExperiencePage),
      },
      {
        path: 'artisans/:id',
        loadComponent: () => import('@features/artisan/artisan-page').then((m) => m.ArtisanPage),
      },
      {
        path: 'guides/:id',
        loadComponent: () => import('@features/guide/guide-page').then((m) => m.GuidePage),
      },
      {
        path: 'organised-trips',
        loadComponent: () => import('@features/organised-trips/organised-trips-page').then((m) => m.OrganisedTripsPage),
      },
      {
        path: 'trips/:token',
        loadComponent: () => import('@features/trip/trip-page').then((m) => m.TripPage),
      },
      {
        path: 'cart',
        loadComponent: () => import('@features/cart/cart-page').then((m) => m.CartPage),
      },

      // ── The client area ──────────────────────────────────────────────────
      {
        path: 'book/:type/:id',
        canActivate: [clientGuard],
        loadComponent: () => import('@features/booking/book-page').then((m) => m.BookPage),
      },
      {
        path: 'checkout',
        canActivate: [clientGuard],
        loadComponent: () => import('@features/checkout/checkout-page').then((m) => m.CheckoutPage),
      },
      {
        path: 'checkout/:checkoutId',
        canActivate: [clientGuard],
        loadComponent: () => import('@features/checkout/pay-checkout').then((m) => m.PayCheckout),
      },
      {
        path: 'account',
        canActivate: [clientGuard],
        children: [
          { path: '', loadComponent: () => import('@features/client/home/client-home').then((m) => m.ClientHome) },
          {
            path: 'orders',
            loadComponent: () => import('@features/client/orders/orders-page').then((m) => m.OrdersPage),
          },
          {
            path: 'orders/:id',
            loadComponent: () => import('@features/client/orders/order-page').then((m) => m.OrderPage),
          },
          {
            path: 'bookings',
            loadComponent: () => import('@features/client/bookings/bookings-page').then((m) => m.BookingsPage),
          },
          {
            path: 'bookings/:id',
            loadComponent: () => import('@features/client/bookings/booking-page').then((m) => m.BookingPage),
          },
          {
            path: 'favourites',
            loadComponent: () => import('@features/client/favourites/favourites').then((m) => m.Favourites),
          },
          {
            path: 'messages',
            loadComponent: () => import('@features/client/chat/client-chat').then((m) => m.ClientChat),
          },
          {
            path: 'notifications',
            loadComponent: () => import('@features/client/notifications/notifications').then((m) => m.Notifications),
          },
          {
            path: 'support',
            loadComponent: () => import('@features/client/support/support-chat').then((m) => m.SupportChat),
          },
          {
            path: 'profile',
            loadComponent: () => import('@features/client/profile/client-profile').then((m) => m.ClientProfilePage),
          },
        ],
      },
    ],
  },

  // ── The legacy app's addresses, kept working for old links and bookmarks ──
  { path: 'dashboard-client', redirectTo: 'account' },
  // Functions, not '/products/:id': the server works out redirects itself and leaves a ':id'
  // string as it is (seen: /product-details/x → /product-details/products/:id).
  { path: 'product-details/:id', redirectTo: ({ params }) => `/products/${params['id']}` },
  { path: 'artisan-profile/:id', redirectTo: ({ params }) => `/artisans/${params['id']}` },
  { path: 'guide-profile/:id', redirectTo: ({ params }) => `/guides/${params['id']}` },
  { path: 'favourites', redirectTo: 'account/favourites' },
  { path: 'client-chat', redirectTo: 'account/messages' },
  { path: 'notifications', redirectTo: 'account/notifications' },
  { path: 'support-chat', redirectTo: 'account/support' },
  { path: 'client-profile', redirectTo: 'account/profile' },

  { path: '**', loadComponent: () => import('@features/not-found/not-found').then((m) => m.NotFound) },
];
