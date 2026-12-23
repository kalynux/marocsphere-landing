import { Component, CUSTOM_ELEMENTS_SCHEMA, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { FavoritesService } from '@core/services/favorites.service';
import { ClientGate } from '@core/auth/client-gate';
import { PageMeta } from '@core/api/api';
import { ExperienceCard, ProductCard, PublicArtisan, PublicGuide } from '@core/models/catalog';
import { Favorite, FavoriteType } from '@core/models/engagement';
import { FavouritesEmptyState } from '@shared/components/favourites-empty-state/favourites-empty-state';
import { MadPipe } from '@shared/pipes/mad.pipe';
import { avatarUrl, formatDuration, fullName, imageOr } from '@shared/utils/display.utils';
import { craftLabelKey } from '@shared/utils/catalog-labels';

type SortOption = 'date' | 'price-asc' | 'price-desc' | 'rating';
const TABS: { type: FavoriteType; key: string }[] = [
  { type: 'EXPERIENCE', key: 'FAVOURITES.EXPERIENCES' },
  { type: 'GUIDE', key: 'FAVOURITES.GUIDES' },
  { type: 'PRODUCT', key: 'FAVOURITES.PRODUCTS' },
  { type: 'ARTISAN', key: 'FAVOURITES.ARTISANS' },
];
const PAGE = 100;

/** The client's saved experiences, guides, products and artisans. */
@Component({
  selector: 'app-favourites',
  imports: [RouterLink, TranslatePipe, FavouritesEmptyState, MadPipe, DecimalPipe],
  templateUrl: './favourites.html',
  styleUrls: ['./favourites.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class Favourites implements OnInit {
  private readonly favorites = inject(FavoritesService);
  private readonly gate = inject(ClientGate);

  readonly tabs = TABS;
  readonly activeTab = signal<FavoriteType>('EXPERIENCE');
  readonly searchQuery = signal('');
  readonly sortBy = signal<SortOption>('date');
  readonly items = signal<Favorite[]>([]);
  readonly meta = signal<PageMeta | null>(null);
  readonly isLoading = signal(false);
  readonly error = signal('');
  readonly toast = signal('');
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  readonly visible = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const list = q ? this.items().filter((f) => this.title(f).toLowerCase().includes(q)) : [...this.items()];
    switch (this.sortBy()) {
      case 'price-asc': return list.sort((a, b) => (this.price(a) ?? Number.MAX_VALUE) - (this.price(b) ?? Number.MAX_VALUE));
      case 'price-desc': return list.sort((a, b) => (this.price(b) ?? -1) - (this.price(a) ?? -1));
      case 'rating': return list.sort((a, b) => this.rating(b) - this.rating(a));
      default: return list;
    }
  });

  readonly imageOr = imageOr;
  readonly formatDuration = formatDuration;
  readonly avatarUrl = avatarUrl;
  readonly craftLabelKey = craftLabelKey;

  ngOnInit(): void {
    this.load(1);
  }

  setActiveTab(type: FavoriteType): void {
    if (type === this.activeTab()) return;
    this.activeTab.set(type);
    this.load(1);
  }

  onSortChange(value: string): void {
    this.sortBy.set(value as SortOption);
  }

  loadMore(): void {
    const m = this.meta();
    if (m && m.page < m.pages) this.load(m.page + 1);
  }

  remove(f: Favorite): void {
    this.favorites.remove(f.itemType, f.itemId).subscribe({
      next: () => {
        this.items.update((list) => list.filter((x) => x.id !== f.id));
        this.showToast('FAVOURITES.REMOVED_TOAST');
      },
      error: () => this.error.set('COMMON.ERROR_GENERIC'),
    });
  }

  chatWith(type: 'ARTISAN' | 'GUIDE', id: string): void {
    this.gate.chatWith(type, id).subscribe({ error: () => this.error.set('COMMON.ERROR_GENERIC') });
  }

  // Narrowing helpers for the template.
  exp(f: Favorite): ExperienceCard | null {
    return f.itemType === 'EXPERIENCE' ? (f.item as ExperienceCard | null) : null;
  }
  prod(f: Favorite): ProductCard | null {
    return f.itemType === 'PRODUCT' ? (f.item as ProductCard | null) : null;
  }
  guide(f: Favorite): PublicGuide | null {
    return f.itemType === 'GUIDE' ? (f.item as PublicGuide | null) : null;
  }
  artisan(f: Favorite): PublicArtisan | null {
    return f.itemType === 'ARTISAN' ? (f.item as PublicArtisan | null) : null;
  }

  title(f: Favorite): string {
    const e = this.exp(f);
    if (e) return e.title;
    const p = this.prod(f);
    if (p) return p.name;
    const person = this.guide(f) ?? this.artisan(f);
    return person ? fullName(person.firstName, person.lastName) : '';
  }

  private price(f: Favorite): number | null {
    return this.exp(f)?.pricePerPerson ?? this.prod(f)?.sale?.price ?? this.prod(f)?.workshop?.pricePerPerson
      ?? this.guide(f)?.privateTour?.pricePerHour ?? null;
  }

  private rating(f: Favorite): number {
    const item = f.item as { ratingAverage?: number } | null;
    return item?.ratingAverage ?? 0;
  }

  private load(page: number): void {
    const type = this.activeTab();
    this.isLoading.set(true);
    this.error.set('');
    if (page === 1) this.items.set([]);
    this.favorites.list({ itemType: type, page, limit: PAGE }).subscribe({
      next: (r) => {
        if (type !== this.activeTab()) return;
        this.items.update((list) => (page === 1 ? r.items : [...list, ...r.items]));
        this.meta.set(r.meta);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.error.set('COMMON.ERROR_GENERIC');
      },
    });
  }

  private showToast(key: string): void {
    this.toast.set(key);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(''), 3000);
  }
}
