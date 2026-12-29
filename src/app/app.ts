import { Component, DestroyRef, ElementRef, PLATFORM_ID, afterNextRender, effect, inject, viewChild } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, interval } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PlatformReviewPrompt } from '@shared/components/platform-review-prompt';
import { ConfirmAddressBanner } from '@shared/components/confirm-address/confirm-address-banner';
import { TestSiteBanner } from '@shared/components/test-site-banner/test-site-banner';
import { LanguageService } from '@core/i18n/language.service';
import { SeoService } from '@core/seo/seo.service';
import { Session } from '@core/auth/session';
import { CartService } from '@core/services/cart.service';
import { FavoritesService } from '@core/services/favorites.service';
import { NotificationsService } from '@core/services/notifications.service';

/** Pages search engines must never index: forms, the cart and the client area. */
const PRIVATE_ROUTE_PREFIXES = [
  '/login', '/sign-up', '/forgot-password', '/reset-password', '/verify-email', '/change-email', '/stop-emails',
  '/cart', '/checkout', '/book', '/account',
];

/** Pages a visitor cannot use: when the session ends there, the sign-in opens and comes back. */
const CLIENT_AREA = ['/checkout', '/book', '/account'];

/** How often the bell's count is refreshed while a client is signed in. */
const UNREAD_POLL_MS = 60_000;

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, PlatformReviewPrompt, TestSiteBanner, ConfirmAddressBanner],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly banners = viewChild.required<ElementRef<HTMLElement>>('banners');
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);
  private readonly session = inject(Session);
  private readonly cart = inject(CartService);
  private readonly favorites = inject(FavoritesService);
  private readonly notifications = inject(NotificationsService);

  constructor() {
    // Applies the saved interface language (its constructor does the work).
    inject(LanguageService);

    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => this.enforceNoindex());

    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;

    // The client area fills the screen under the banners, whatever their height (styles.css).
    afterNextRender(() => {
      const banners = this.banners().nativeElement;
      new ResizeObserver(() => document.documentElement.style.setProperty('--banners', `${banners.offsetHeight}px`)).observe(banners);
    });

    void this.session.ready();
    // Whatever signed the client in or out (login page, logout, a 401), the cart, the hearts and
    // the bell follow.
    effect(() => {
      const status = this.session.status();
      if (status === 'unknown') return;
      if (this.session.isClient()) {
        this.cart.load().subscribe({ error: () => {} });
        this.favorites.loadIds().subscribe({ error: () => {} });
        this.notifications.refreshUnread().subscribe({ error: () => {} });
      } else {
        this.cart.signedOut();
        this.favorites.signedOut();
        this.notifications.unread.set(0);
      }
    });
    effect(() => {
      if (this.session.expirations() === 0) return;
      const url = this.router.url;
      if (isUnder(CLIENT_AREA, url)) void this.router.navigate(['/login'], { queryParams: { next: url } });
    });
    interval(UNREAD_POLL_MS)
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(() => {
        if (this.session.isClient() && document.visibilityState === 'visible') {
          this.notifications.refreshUnread().subscribe({ error: () => {} });
        }
      });
  }

  private enforceNoindex(): void {
    if (isUnder(PRIVATE_ROUTE_PREFIXES, this.router.url)) this.seo.setNoindex();
  }
}

function isUnder(prefixes: readonly string[], url: string): boolean {
  const path = url.split(/[?#]/)[0];
  return prefixes.some((prefix) => path === prefix || path.startsWith(prefix + '/'));
}
