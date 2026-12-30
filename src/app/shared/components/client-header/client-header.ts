import { CUSTOM_ELEMENTS_SCHEMA, Component, DestroyRef, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { filter } from 'rxjs';
import { Session } from '@core/auth/session';
import { CartService } from '@core/services/cart.service';
import { NotificationsService } from '@core/services/notifications.service';
import { PlatformService } from '@core/services/platform.service';
import { LanguageSwitcherComponent } from '../language-switcher/language-switcher';
import { DashboardUiBridge } from '../../ui-bridge';
import { initials } from '../../utils/display.utils';
import { CurrencySwitcher } from '../currency-switcher';

/** The client cockpit: the sidebar every client-area page sits next to. */
@Component({
  selector: 'app-client-header',
  imports: [RouterLink, TranslatePipe, LanguageSwitcherComponent, CurrencySwitcher],
  templateUrl: './client-header.html',
  styleUrls: ['./client-header.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'onEscape()',
  },
})
export class ClientHeader {
  private readonly router = inject(Router);
  private readonly session = inject(Session);
  private readonly notifications = inject(NotificationsService);
  private readonly cart = inject(CartService);
  protected readonly dashboardBridge = inject(DashboardUiBridge);

  readonly userMenuOpen = signal(false);
  readonly mobileOpen = signal(false);

  private readonly currentUrl = signal(this.router.url);
  private readonly platform = inject(PlatformService);
  /** The assistant can be turned off: `/account` is then a home without a chat. */
  protected readonly assistantOn = computed(() => this.platform.known() && !this.platform.assistantOff());

  protected readonly communityOff = this.platform.communityOff;

  /** Active sidebar entry, from the current URL. */
  readonly cockpitActive = computed(() => {
    const url = this.currentUrl().split('?')[0];
    if (url === '/account') return 'dashboard';
    if (/^\/(marketplace|products|experiences|artisans|guides|book)\b/.test(url)) return 'marketplace';
    if (url.startsWith('/cart') || url.startsWith('/checkout')) return 'cart';
    if (url.startsWith('/account/favourites')) return 'favourites';
    if (url.startsWith('/account/orders')) return 'orders';
    if (url.startsWith('/account/bookings')) return 'bookings';
    if (url.startsWith('/account/itineraries')) return 'itineraries';
    if (url.startsWith('/landmarks')) return 'landmarks';
    if (url.startsWith('/cooperatives')) return 'cooperatives';
    if (url.startsWith('/departures')) return 'departures';
    if (url.startsWith('/community/travel') || url.startsWith('/account/travel')) return 'travel';
    if (url.startsWith('/community')) return 'community';
    if (url.startsWith('/account/posts')) return 'posts';
    if (url.startsWith('/account/messages')) return 'chat';
    if (url.startsWith('/account/notifications')) return 'notifications';
    if (url.startsWith('/account/support')) return 'support';
    if (url.startsWith('/account/profile')) return 'profile';
    return '';
  });

  /** Dashboard-only tools (conversations overlay, new chat). */
  readonly showChatTools = computed(() => this.assistantOn() && this.cockpitActive() === 'dashboard');

  readonly userMenuWrap = viewChild<ElementRef<HTMLElement>>('userMenuWrap');
  readonly mobileWrap = viewChild<ElementRef<HTMLElement>>('mobileWrap');

  readonly displayName = this.session.displayName;
  readonly clientInitials = computed(() => initials(this.session.displayName()));
  readonly unreadCount = this.notifications.unread;
  readonly cartCount = this.cart.itemCount;

  constructor() {
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((e) => {
        this.currentUrl.set(e.urlAfterRedirects);
        this.mobileOpen.set(false);
      });
  }

  toggleUserMenu(): void {
    this.userMenuOpen.update((open) => !open);
  }

  closeUserMenu(): void {
    this.userMenuOpen.set(false);
  }

  toggleMobileMenu(event: Event): void {
    event.stopPropagation();
    this.mobileOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.mobileOpen.set(false);
  }

  onEscape(): void {
    this.userMenuOpen.set(false);
    this.mobileOpen.set(false);
  }

  onDocumentClick(event: Event): void {
    const target = event.target as Node;
    if (this.userMenuOpen() && !this.isInside(this.userMenuWrap(), target)) this.userMenuOpen.set(false);
    if (this.mobileOpen() && !this.isInside(this.mobileWrap(), target)) this.mobileOpen.set(false);
  }

  private isInside(ref: ElementRef<HTMLElement> | undefined, target: Node): boolean {
    return !!ref && ref.nativeElement.contains(target);
  }

  logout(): void {
    const leave = () => void this.router.navigateByUrl('/');
    this.session.logout().subscribe({ complete: leave, error: leave });
  }
}
