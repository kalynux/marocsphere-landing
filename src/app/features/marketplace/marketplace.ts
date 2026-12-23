import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, OnInit, WritableSignal, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable, Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { CatalogService } from '@core/services/catalog.service';
import { FavoritesService } from '@core/services/favorites.service';
import { ClientGate } from '@core/auth/client-gate';
import { Page, PageMeta } from '@core/api/api';
import { ApiError } from '@core/api/api-error';
import { ExperienceCard, ProductCard, PublicGuide } from '@core/models/catalog';
import { FavoriteType } from '@core/models/engagement';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { avatarUrl, formatDuration, fullName, imageOr } from '@shared/utils/display.utils';
import { badgeClasses, badgeIcon, badgeLabelKey, hasBadge } from '@shared/utils/badge.utils';

type MarketplaceTab = 'experiences' | 'guides' | 'products';
const TABS: MarketplaceTab[] = ['experiences', 'guides', 'products'];
const PAGE_SIZE = 12;

/** Destination chips: a click searches for the place. Local pictures (the legacy page hot-linked them). */
const DESTINATIONS = [
  { name: 'Marrakech', image: '/images/marrakech1.png' },
  { name: 'Sahara', image: '/images/Men walking through Moroccan desert.jpg' },
  { name: 'Chefchaouen', image: '/images/Chefchaouen,.jpg' },
  { name: 'Essaouira', image: '/images/Essaouira.jpg' },
  { name: 'Atlas', image: '/images/Atlas.jpg' },
  { name: 'Fès', image: '/images/morocco.jpg' },
  { name: 'Agafay', image: '/images/Moon over Morocco.jpg' },
].map((d) => ({ ...d, image: encodeURI(d.image) }));

/** Public marketplace (server-rendered): experiences, guides and products, with search and paging. */
@Component({
  selector: 'app-marketplace',
  imports: [RouterLink, TranslatePipe, MadPipe, DecimalPipe],
  templateUrl: './marketplace.html',
  styleUrls: ['./marketplace.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class Marketplace implements OnInit {
  private readonly catalog = inject(CatalogService);
  private readonly favorites = inject(FavoritesService);
  private readonly gate = inject(ClientGate);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly search$ = new Subject<string>();

  readonly destinations = DESTINATIONS;
  readonly activeTab = signal<MarketplaceTab>('experiences');
  readonly searchQuery = signal('');
  readonly isLoading = signal(false);
  readonly errorKey = signal('');

  readonly experiences = signal<ExperienceCard[]>([]);
  readonly guides = signal<PublicGuide[]>([]);
  readonly products = signal<ProductCard[]>([]);
  readonly meta = signal<PageMeta | null>(null);
  readonly canLoadMore = computed(() => {
    const m = this.meta();
    return !!m && m.page < m.pages;
  });
  readonly isEmpty = computed(() => {
    if (this.isLoading()) return false;
    switch (this.activeTab()) {
      case 'experiences': return this.experiences().length === 0;
      case 'guides': return this.guides().length === 0;
      default: return this.products().length === 0;
    }
  });

  readonly imageOr = imageOr;
  readonly formatDuration = formatDuration;
  readonly badgeClasses = badgeClasses;
  readonly badgeIcon = badgeIcon;
  readonly badgeLabelKey = badgeLabelKey;
  readonly hasBadge = hasBadge;

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const tab = params.get('tab') as MarketplaceTab | null;
    if (tab && TABS.includes(tab)) this.activeTab.set(tab);
    this.searchQuery.set((params.get('q') ?? '').slice(0, 100));
    this.search$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.reload());
    this.reload();
  }

  setActiveTab(tab: MarketplaceTab): void {
    if (tab === this.activeTab()) return;
    this.activeTab.set(tab);
    this.reload();
  }

  onSearchInput(value: string): void {
    this.searchQuery.set(value.slice(0, 100));
    this.search$.next(this.searchQuery().trim());
  }

  pickDestination(name: string): void {
    this.searchQuery.set(name);
    this.reload();
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.reload();
  }

  loadMore(): void {
    const m = this.meta();
    if (m && m.page < m.pages) this.load(m.page + 1);
  }

  private reload(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: this.activeTab() === 'experiences' ? null : this.activeTab(), q: this.searchQuery().trim() || null },
      replaceUrl: true,
    });
    this.load(1);
  }

  private load(page: number): void {
    const tab = this.activeTab();
    const q = this.searchQuery().trim();
    this.isLoading.set(true);
    this.errorKey.set('');
    if (page === 1) this.meta.set(null);
    const done = <T>(target: WritableSignal<T[]>) => ({
      next: (result: Page<T>) => {
        if (tab !== this.activeTab()) return;
        target.update((items) => (page === 1 ? result.items : [...items, ...result.items]));
        this.meta.set(result.meta);
        this.isLoading.set(false);
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        this.errorKey.set(ApiError.from(err).code === 'NETWORK_ERROR' ? 'COMMON.ERROR_NETWORK' : 'MARKETPLACE.ERROR_LOAD');
      },
    });
    const query = { page, limit: PAGE_SIZE, q };
    if (tab === 'experiences') {
      this.catalog.experiences(query).subscribe(done(this.experiences));
    } else if (tab === 'guides') {
      // Guides have no text search: the query box filters by city.
      this.catalog.guides({ page, limit: PAGE_SIZE, city: q }).subscribe(done(this.guides));
    } else {
      this.catalog.products(query).subscribe(done(this.products));
    }
  }

  // ---- client actions ----

  isFavorite(type: FavoriteType, id: string): boolean {
    return this.favorites.isFavorite(type, id);
  }

  toggleFavorite(type: FavoriteType, id: string): void {
    if (!this.gate.allow()) return this.notClient();
    this.run(this.favorites.toggle(type, id));
  }

  bookGuide(guide: PublicGuide): void {
    void this.router.navigate(['/book/guide', guide.id]);
  }

  openChatWithGuide(guideId: string): void {
    if (!this.gate.allow()) return this.notClient();
    this.run(this.gate.chatWith('GUIDE', guideId));
  }

  private run(action: Observable<unknown>): void {
    action.subscribe({ error: () => this.errorKey.set('COMMON.ERROR_GENERIC') });
  }

  private notClient(): void {
    // A signed-in partner or staff member: the gate did not redirect.
    if (this.gate.signedInOtherRole()) this.errorKey.set('COMMON.CLIENTS_ONLY');
  }

  // ---- display ----

  guideName(guide: { firstName: string; lastName: string }): string {
    return fullName(guide.firstName, guide.lastName);
  }

  guideAvatar(guide: { firstName: string; lastName: string }): string {
    return avatarUrl(this.guideName(guide));
  }
}
