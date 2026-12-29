import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ExperienceCard, ProductCard, PublicArtisan, PublicGuide } from '@core/models/catalog';
import { Favorite, FavoriteType } from '@core/models/engagement';
import { FavoritesService } from '@core/services/favorites.service';
import { ArtisanCardView } from '@shared/components/cards/artisan-card';
import { ExperienceCardView } from '@shared/components/cards/experience-card';
import { GuideCardView } from '@shared/components/cards/guide-card';
import { ProductCardView } from '@shared/components/cards/product-card';
import { FavouritesEmptyState } from '@shared/components/favourites-empty-state/favourites-empty-state';
import { FormError } from '@shared/components/form-error/form-error';
import { ListFoot } from '@shared/components/list-foot';
import { fullName } from '@shared/utils/display.utils';
import { ItemActions } from '@shared/utils/item-actions';
import { pagedList } from '@shared/utils/paged-list';

type SortOption = 'date' | 'price-asc' | 'price-desc' | 'rating';
const PRICE: SortOption[] = ['price-asc', 'price-desc'];
/** Only people are rated: a product and an experience are sorted by price, an artisan by rating. */
const TABS: { type: FavoriteType; key: string; sorts: SortOption[] }[] = [
  { type: 'EXPERIENCE', key: 'FAVOURITES.EXPERIENCES', sorts: ['date', ...PRICE] },
  { type: 'GUIDE', key: 'FAVOURITES.GUIDES', sorts: ['date', 'rating', ...PRICE] },
  { type: 'PRODUCT', key: 'FAVOURITES.PRODUCTS', sorts: ['date', ...PRICE] },
  { type: 'ARTISAN', key: 'FAVOURITES.ARTISANS', sorts: ['date', 'rating'] },
];
const SORT_KEYS: Record<SortOption, string> = {
  date: 'FAVOURITES.SORT_DATE',
  rating: 'FAVOURITES.SORT_RATED',
  'price-asc': 'FAVOURITES.SORT_PRICE_LOW',
  'price-desc': 'FAVOURITES.SORT_PRICE_HIGH',
};
const PAGE_SIZE = 100;

/** The client's saved experiences, guides, products and artisans. */
@Component({
  selector: 'app-favourites',
  imports: [TranslatePipe, FavouritesEmptyState, ArtisanCardView, ExperienceCardView, GuideCardView, ProductCardView, FormError, ListFoot],
  providers: [ItemActions],
  templateUrl: './favourites.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class Favourites {
  private readonly favorites = inject(FavoritesService);
  protected readonly actions = inject(ItemActions);

  readonly tabs = TABS;
  readonly sortKeys = SORT_KEYS;
  readonly activeTab = signal<FavoriteType>('EXPERIENCE');
  readonly sorts = computed(() => TABS.find((t) => t.type === this.activeTab())!.sorts);
  readonly searchQuery = signal('');
  readonly sortBy = signal<SortOption>('date');
  readonly list = pagedList<Favorite>((page) => this.favorites.list({ itemType: this.activeTab(), page, limit: PAGE_SIZE }));

  readonly visible = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    // An emptied heart takes the card away.
    const list = this.list.items().filter((f) => this.favorites.isFavorite(f.itemType, f.itemId) && (!q || this.title(f).toLowerCase().includes(q)));
    switch (this.sortBy()) {
      case 'price-asc': return list.sort((a, b) => (this.price(a) ?? Number.MAX_VALUE) - (this.price(b) ?? Number.MAX_VALUE));
      case 'price-desc': return list.sort((a, b) => (this.price(b) ?? -1) - (this.price(a) ?? -1));
      case 'rating': return list.sort((a, b) => this.rating(b) - this.rating(a));
      default: return list;
    }
  });

  constructor() {
    this.list.reload();
  }

  setActiveTab(type: FavoriteType): void {
    if (type === this.activeTab()) return;
    this.activeTab.set(type);
    if (!this.sorts().includes(this.sortBy())) this.sortBy.set('date');
    this.list.reload();
  }

  onSortChange(value: string): void {
    this.sortBy.set(value as SortOption);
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

  private title(f: Favorite): string {
    const person = this.guide(f) ?? this.artisan(f);
    return this.exp(f)?.title ?? this.prod(f)?.name ?? fullName(person?.firstName, person?.lastName);
  }

  private price(f: Favorite): number | null {
    return this.exp(f)?.pricePerPerson ?? this.prod(f)?.sale?.price ?? this.prod(f)?.workshop?.pricePerPerson
      ?? this.guide(f)?.privateTour?.pricePerHour ?? null;
  }

  private rating(f: Favorite): number {
    return (this.guide(f) ?? this.artisan(f))?.ratingAverage ?? 0;
  }
}
