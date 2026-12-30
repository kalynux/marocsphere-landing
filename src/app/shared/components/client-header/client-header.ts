import { CUSTOM_ELEMENTS_SCHEMA, Component, DestroyRef, ElementRef, computed, inject, linkedSignal, signal, viewChild } from '@angular/core';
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

interface Entry {
  id: string;
  path: string;
  query?: Record<string, string>;
  icon: string;
  label: string;
  community?: boolean;
}

/** In the order of a trip: prepare it, go with others, what was booked and bought, get help. */
const MENU: readonly { label: string; icon: string; entries: readonly Entry[] }[] = [
  {
    label: 'CLIENT_HEADER.GROUP_PREPARE',
    icon: 'lucide:compass',
    entries: [
      { id: 'itineraries', path: '/account/itineraries', icon: 'lucide:map', label: 'CLIENT.MY_ITINERARIES' },
      { id: 'landmarks', path: '/landmarks', icon: 'lucide:landmark', label: 'LANDMARKS.TITLE' },
      { id: 'marketplace', path: '/marketplace', icon: 'lucide:compass', label: 'CLIENT_HEADER.MARKETPLACE' },
      { id: 'cooperatives', path: '/cooperatives', icon: 'lucide:handshake', label: 'COOPERATIVES.TITLE' },
      { id: 'favourites', path: '/account/favourites', icon: 'lucide:heart', label: 'CLIENT_HEADER.MY_FAVOURITES' },
    ],
  },
  {
    label: 'CLIENT_HEADER.GROUP_TOGETHER',
    icon: 'lucide:users',
    entries: [
      { id: 'departures', path: '/departures', icon: 'lucide:calendar', label: 'DEPARTURES.TITLE' },
      { id: 'travel', path: '/community/travel', icon: 'lucide:tent', label: 'CLIENT_HEADER.TRAVEL_GROUPS', community: true },
      { id: 'community', path: '/community', icon: 'lucide:users', label: 'COMMUNITY.MENU', community: true },
      { id: 'posts', path: '/account/posts', icon: 'lucide:camera', label: 'COMMUNITY.MY_POSTS', community: true },
    ],
  },
  {
    label: 'CLIENT_HEADER.GROUP_MINE',
    icon: 'lucide:ticket',
    entries: [
      { id: 'my-departures', path: '/departures', query: { scope: 'MINE' }, icon: 'lucide:calendar-check', label: 'DEPARTURES.MINE' },
      { id: 'bookings', path: '/account/bookings', icon: 'lucide:ticket', label: 'BOOKINGS.TITLE' },
      { id: 'orders', path: '/account/orders', icon: 'lucide:package', label: 'ORDERS.TITLE' },
      { id: 'cart', path: '/cart', icon: 'lucide:shopping-bag', label: 'CART.TITLE' },
    ],
  },
  {
    label: 'CLIENT_HEADER.GROUP_HELP',
    icon: 'lucide:headphones',
    entries: [
      { id: 'chat', path: '/account/messages', icon: 'lucide:message-circle', label: 'CLIENT_HEADER.CHAT' },
      { id: 'notifications', path: '/account/notifications', icon: 'lucide:bell', label: 'CLIENT_HEADER.NOTIFICATIONS' },
      { id: 'support', path: '/account/support', icon: 'lucide:headphones', label: 'CLIENT_HEADER.SUPPORT' },
    ],
  },
];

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
  /** The assistant can be turned off: its entry goes. */
  protected readonly assistantOn = computed(() => this.platform.known() && !this.platform.assistantOff());

  protected readonly menu = computed(() => MENU.map((g) => ({ ...g, entries: g.entries.filter((e) => !e.community || !this.platform.communityOff()) })));

  /** Active sidebar entry, from the current URL. */
  readonly cockpitActive = computed(() => {
    const [url, query] = this.currentUrl().split('?');
    if (url === '/account') return 'dashboard';
    if (url === '/account/guide') return 'guide';
    if (/^\/(marketplace|products|experiences|artisans|guides|book)\b/.test(url)) return 'marketplace';
    if (url.startsWith('/cart') || url.startsWith('/checkout')) return 'cart';
    if (url.startsWith('/account/favourites')) return 'favourites';
    if (url.startsWith('/account/orders')) return 'orders';
    if (url.startsWith('/account/bookings')) return 'bookings';
    if (url.startsWith('/account/itineraries')) return 'itineraries';
    if (url.startsWith('/landmarks')) return 'landmarks';
    if (url.startsWith('/cooperatives')) return 'cooperatives';
    if (url.startsWith('/departures')) return query?.includes('scope=MINE') ? 'my-departures' : 'departures';
    if (url.startsWith('/community/travel') || url.startsWith('/account/travel')) return 'travel';
    if (url.startsWith('/community')) return 'community';
    if (url.startsWith('/account/posts')) return 'posts';
    if (url.startsWith('/account/messages')) return 'chat';
    if (url.startsWith('/account/notifications')) return 'notifications';
    if (url.startsWith('/account/support')) return 'support';
    if (url.startsWith('/account/profile')) return 'profile';
    return '';
  });

  private readonly currentGroup = computed(() => MENU.find((g) => g.entries.some((e) => e.id === this.cockpitActive()))?.label ?? null);
  /** One group open at a time: that of the page, until another is chosen. */
  protected readonly opened = linkedSignal(() => this.currentGroup());

  protected toggle(label: string): void {
    this.opened.update((open) => (open === label ? null : label));
  }

  /** The count beside an entry. */
  protected waiting(id: string): number {
    return id === 'cart' ? this.cartCount() : id === 'notifications' ? this.unreadCount() : 0;
  }

  /** Shown on a closed group: what someone tells the traveller. The cart is not a reminder to buy. */
  protected waitingIn(entries: readonly Entry[]): number {
    return entries.some((e) => e.id === 'notifications') ? this.unreadCount() : 0;
  }

  /** The assistant's own tools (conversations overlay, new chat). */
  readonly showChatTools = computed(() => this.assistantOn() && this.cockpitActive() === 'guide');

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
