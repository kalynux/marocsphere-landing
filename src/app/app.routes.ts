import { Routes } from '@angular/router';
import { clientGuard, guestGuard } from '@core/auth/guards';

/** A page with something typed and not saved asks before it closes. */
const askedToLeave = (page: { mayLeave(): boolean | Promise<boolean> }) => page.mayLeave();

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
    title: 'PAGE_TITLE.LOGIN',
    canActivate: [guestGuard],
    loadComponent: () => import('@features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'sign-up',
    title: 'PAGE_TITLE.SIGN_UP',
    canActivate: [guestGuard],
    loadComponent: () => import('@features/auth/sign-up/sign-up').then((m) => m.SignUp),
  },
  {
    path: 'forgot-password',
    title: 'PASSWORD_RESET.FORGOT_TITLE',
    loadComponent: () => import('@features/auth/links/forgot-password').then((m) => m.ForgotPassword),
  },
  // The API writes these four addresses in its mails: never rename them. Open signed in or not.
  {
    path: 'reset-password',
    title: 'PASSWORD_RESET.TITLE',
    loadComponent: () => import('@features/auth/links/reset-password').then((m) => m.ResetPassword),
  },
  {
    path: 'verify-email',
    title: 'EMAIL_VERIFICATION.TITLE',
    loadComponent: () => import('@features/auth/links/verify-email').then((m) => m.VerifyEmail),
  },
  {
    path: 'change-email',
    title: 'EMAIL_CHANGE.PAGE_TITLE',
    loadComponent: () => import('@features/auth/links/change-email').then((m) => m.ChangeEmail),
  },
  {
    path: 'stop-emails',
    title: 'EMAIL_PREFERENCES.STOP_TITLE',
    loadComponent: () => import('@features/auth/links/stop-emails').then((m) => m.StopEmails),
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
        path: 'landmarks',
        loadComponent: () => import('@features/landmarks/landmarks-page').then((m) => m.LandmarksPage),
      },
      {
        path: 'landmarks/:id',
        loadComponent: () => import('@features/landmarks/landmark-page').then((m) => m.LandmarkPage),
      },
      {
        path: 'cooperatives',
        loadComponent: () => import('@features/cooperatives/cooperatives-page').then((m) => m.CooperativesPage),
      },
      {
        path: 'cooperatives/:id',
        loadComponent: () => import('@features/cooperatives/cooperative-page').then((m) => m.CooperativePage),
      },
      {
        // What the QR code of an object opens: printed, so this address never changes.
        path: 'passport/:number',
        loadComponent: () => import('@features/passport/passport-page').then((m) => m.PassportPage),
      },
      {
        // The private page of a host, an ambassador, an animator, a cooperative or an agency: `#key=…`.
        path: 'partner-space',
        loadComponent: () => import('@features/network/partner-space-page').then((m) => m.PartnerSpacePage),
      },
      {
        path: 'work-with-us',
        loadComponent: () => import('@features/network/join-page').then((m) => m.JoinPage),
      },
      {
        path: 'departures',
        loadComponent: () => import('@features/departures/departures-page').then((m) => m.DeparturesPage),
      },
      {
        path: 'departures/:id',
        loadComponent: () => import('@features/departures/departure-page').then((m) => m.DeparturePage),
      },
      {
        path: 'community',
        loadComponent: () => import('@features/community/community-page').then((m) => m.CommunityPage),
      },
      {
        path: 'community/groups',
        loadComponent: () => import('@features/community/groups-page').then((m) => m.GroupsPage),
      },
      {
        path: 'community/groups/:slug',
        loadComponent: () => import('@features/community/group-page').then((m) => m.GroupPage),
      },
      {
        path: 'community/travel',
        loadComponent: () => import('@features/community/travel-page').then((m) => m.TravelPage),
      },
      {
        path: 'community/travel/:id',
        loadComponent: () => import('@features/community/travel-group-page').then((m) => m.TravelGroupPage),
      },
      {
        path: 'community/posts/:id',
        loadComponent: () => import('@features/community/post-page').then((m) => m.PostPage),
      },
      {
        path: 'trips/:token',
        loadComponent: () => import('@features/trip/trip-page').then((m) => m.TripPage),
      },
      {
        path: 'cart',
        title: 'CART.TITLE',
        loadComponent: () => import('@features/cart/cart-page').then((m) => m.CartPage),
      },

      // ── The client area ──────────────────────────────────────────────────
      {
        path: 'book/:type/:id',
        title: 'BOOK.TITLE',
        canActivate: [clientGuard],
        loadComponent: () => import('@features/booking/book-page').then((m) => m.BookPage),
      },
      {
        path: 'checkout',
        title: 'CHECKOUT.TITLE',
        canActivate: [clientGuard],
        loadComponent: () => import('@features/checkout/checkout-page').then((m) => m.CheckoutPage),
      },
      {
        path: 'checkout/:checkoutId',
        title: 'CHECKOUT.STEP_PAYMENT',
        canActivate: [clientGuard],
        loadComponent: () => import('@features/checkout/pay-checkout').then((m) => m.PayCheckout),
      },
      {
        path: 'account',
        canActivate: [clientGuard],
        children: [
          {
            path: '',
            title: 'PAGE_TITLE.ACCOUNT',
            loadComponent: () => import('@features/client/today/today-page').then((m) => m.TodayPage),
          },
          {
            path: 'guide',
            title: 'CLIENT.AI_GUIDE',
            loadComponent: () => import('@features/client/home/client-home').then((m) => m.ClientHome),
          },
          {
            path: 'orders',
            title: 'ORDERS.MY_ORDERS',
            loadComponent: () => import('@features/client/orders/orders-page').then((m) => m.OrdersPage),
          },
          {
            path: 'orders/:id',
            title: 'ORDERS.MY_ORDERS',
            loadComponent: () => import('@features/client/orders/order-page').then((m) => m.OrderPage),
          },
          {
            path: 'bookings',
            title: 'BOOKINGS.TITLE',
            loadComponent: () => import('@features/client/bookings/bookings-page').then((m) => m.BookingsPage),
          },
          {
            path: 'bookings/:id',
            title: 'BOOKINGS.TITLE',
            loadComponent: () => import('@features/client/bookings/booking-page').then((m) => m.BookingPage),
          },
          {
            path: 'itineraries',
            title: 'CLIENT.MY_ITINERARIES',
            loadComponent: () => import('@features/client/itineraries/itineraries-page').then((m) => m.ItinerariesPage),
          },
          {
            path: 'itineraries/:id',
            title: 'CLIENT.MY_ITINERARIES',
            canDeactivate: [askedToLeave],
            loadComponent: () => import('@features/client/itineraries/itinerary-page').then((m) => m.ItineraryPage),
          },
          {
            path: 'posts',
            title: 'COMMUNITY.MY_POSTS',
            loadComponent: () => import('@features/client/posts/posts-page').then((m) => m.PostsPage),
          },
          {
            path: 'posts/new',
            title: 'COMMUNITY.NEW_POST',
            canDeactivate: [askedToLeave],
            loadComponent: () => import('@features/client/posts/post-editor').then((m) => m.PostEditor),
          },
          {
            path: 'posts/:id',
            title: 'COMMUNITY.FINISH_DRAFT',
            canDeactivate: [askedToLeave],
            loadComponent: () => import('@features/client/posts/post-editor').then((m) => m.PostEditor),
          },
          {
            path: 'travel/new',
            title: 'TRAVEL.NEW',
            loadComponent: () => import('@features/client/travel/travel-editor').then((m) => m.TravelEditor),
          },
          {
            path: 'travel/:id/edit',
            title: 'TRAVEL.EDIT',
            loadComponent: () => import('@features/client/travel/travel-editor').then((m) => m.TravelEditor),
          },
          {
            path: 'favourites',
            title: 'CLIENT_HEADER.MY_FAVOURITES',
            loadComponent: () => import('@features/client/favourites/favourites').then((m) => m.Favourites),
          },
          {
            path: 'messages',
            title: 'PAGE_TITLE.MESSAGES',
            loadComponent: () => import('@features/client/chat/client-chat').then((m) => m.ClientChat),
          },
          {
            path: 'notifications',
            title: 'CLIENT_HEADER.NOTIFICATIONS',
            loadComponent: () => import('@features/client/notifications/notifications').then((m) => m.Notifications),
          },
          {
            path: 'support',
            title: 'CLIENT_HEADER.SUPPORT',
            loadComponent: () => import('@features/client/support/support-chat').then((m) => m.SupportChat),
          },
          {
            path: 'profile',
            title: 'CLIENT_PROFILE.TITLE',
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
