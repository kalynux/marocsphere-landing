import { Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Subject, debounceTime, distinctUntilChanged, map } from 'rxjs';
import { ExperienceCard, FilterChoices, ProductCard, PublicArtisan, PublicGuide } from '@core/models/catalog';
import { SeoService } from '@core/seo/seo.service';
import { CatalogService } from '@core/services/catalog.service';
import { ArtisanCardView } from '@shared/components/cards/artisan-card';
import { ExperienceCardView } from '@shared/components/cards/experience-card';
import { GuideCardView } from '@shared/components/cards/guide-card';
import { ProductCardView } from '@shared/components/cards/product-card';
import { FormError } from '@shared/components/form-error/form-error';
import { ListFoot } from '@shared/components/list-foot';
import { ItemActions } from '@shared/utils/item-actions';
import { pagedList } from '@shared/utils/paged-list';
import { FilterFields } from './filter-fields';
import { FIELDS, MarketplaceFilters, MarketplaceTab, NO_FILTERS, TABS, activeCount, readFilters, toQuery, writeFilters } from './marketplace-query';

const PAGE_SIZE = 12;
type Item = ExperienceCard | PublicGuide | ProductCard | PublicArtisan;

const TAB_KEYS: Record<MarketplaceTab, { name: string; heading: string; description: string; title: string }> = {
  experiences: { name: 'MARKETPLACE.EXPERIENCES', heading: 'MARKETPLACE.EXPERIENCES_HEADING', description: 'MARKETPLACE.EXPERIENCES_DESC', title: 'MARKETPLACE.SEO_EXPERIENCES' },
  guides: { name: 'MARKETPLACE.GUIDES', heading: 'MARKETPLACE.GUIDES_HEADING', description: 'MARKETPLACE.GUIDES_DESC', title: 'MARKETPLACE.SEO_GUIDES' },
  products: { name: 'MARKETPLACE.PRODUCTS', heading: 'MARKETPLACE.PRODUCTS_HEADING', description: 'MARKETPLACE.PRODUCTS_DESC', title: 'MARKETPLACE.SEO_PRODUCTS' },
  artisans: { name: 'MARKETPLACE.ARTISANS', heading: 'MARKETPLACE.ARTISANS_HEADING', description: 'MARKETPLACE.ARTISANS_DESC', title: 'MARKETPLACE.SEO_ARTISANS' },
};

/** Destination chips: a click looks for the place. Local pictures (the legacy page hot-linked them). */
const DESTINATIONS = [
  { name: 'Marrakech', image: '/images/marrakech1.png' },
  { name: 'Sahara', image: '/images/Men walking through Moroccan desert.jpg' },
  { name: 'Chefchaouen', image: '/images/Chefchaouen,.jpg' },
  { name: 'Essaouira', image: '/images/Essaouira.jpg' },
  { name: 'Atlas', image: '/images/Atlas.jpg' },
  { name: 'Fès', image: '/images/morocco.jpg' },
  { name: 'Agafay', image: '/images/Moon over Morocco.jpg' },
].map((d) => ({ ...d, image: encodeURI(d.image) }));

/** Public marketplace (server-rendered): experiences, guides, products and artisans. The address holds the filters. */
@Component({
  selector: 'app-marketplace',
  imports: [RouterLink, TranslatePipe, ArtisanCardView, ExperienceCardView, GuideCardView, ProductCardView, FormError, ListFoot, FilterFields],
  providers: [ItemActions],
  templateUrl: './marketplace.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class Marketplace {
  private readonly catalog = inject(CatalogService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);
  private readonly drawer = viewChild<ElementRef<HTMLDialogElement>>('drawer');
  private readonly typed$ = new Subject<string>();

  protected readonly actions = inject(ItemActions);
  protected readonly tabs = TABS;
  protected readonly tabKeys = TAB_KEYS;
  protected readonly destinations = DESTINATIONS;

  protected readonly filters = signal<MarketplaceFilters>({ ...NO_FILTERS, tab: 'experiences' });
  protected readonly search = signal('');
  protected readonly hasSearch = computed(() => FIELDS[this.filters().tab].includes('q'));
  protected readonly filterCount = computed(() => activeCount(this.filters()));
  protected readonly filtered = computed(() => this.filterCount() > 0 || !!this.filters().q);
  /** What each list can be filtered by, once read. */
  private readonly allChoices = signal<Partial<Record<MarketplaceTab, FilterChoices>>>({});
  protected readonly choices = computed(() => this.allChoices()[this.filters().tab] ?? null);
  protected readonly drawerOpen = signal(false);

  protected readonly list = pagedList<Item>((page) => this.fetch(page));
  // One list at a time: its items are of the open tab.
  protected readonly experiences = computed(() => this.list.items() as ExperienceCard[]);
  protected readonly guides = computed(() => this.list.items() as PublicGuide[]);
  protected readonly products = computed(() => this.list.items() as ProductCard[]);
  protected readonly artisans = computed(() => this.list.items() as PublicArtisan[]);

  constructor() {
    let first = true;
    this.route.queryParamMap
      .pipe(
        map(readFilters),
        distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
        takeUntilDestroyed(),
      )
      .subscribe((filters) => {
        const otherTab = first || filters.tab !== this.filters().tab;
        first = false;
        this.filters.set(filters);
        if (this.search().trim() !== (filters.q ?? '')) this.search.set(filters.q ?? '');
        this.list.reload(otherTab);
        if (otherTab) this.loadChoices(filters.tab);
      });
    this.typed$.pipe(debounceTime(350), takeUntilDestroyed()).subscribe((q) => this.change({ q: q.trim() || null }));

    effect(() => {
      const tab = this.filters().tab;
      this.translate.currentLang();
      const keys = TAB_KEYS[tab];
      this.translate.get([keys.title, keys.description]).subscribe((texts: Record<string, string>) => {
        this.seo.clearJsonLd();
        this.seo.apply({
          title: `${texts[keys.title]} | MarocSphere`,
          description: texts[keys.description],
          path: tab === 'experiences' ? '/marketplace' : `/marketplace?tab=${tab}`,
        });
      });
    });
  }

  protected tabParams(tab: MarketplaceTab): Params {
    // The city means the same for the lists that have one: it follows the visitor.
    return writeFilters({ ...NO_FILTERS, tab, city: FIELDS[tab].includes('city') ? this.filters().city : null });
  }

  protected onType(value: string): void {
    this.search.set(value.slice(0, 100));
    this.typed$.next(this.search());
  }

  protected change(changes: Partial<MarketplaceFilters>): void {
    this.open({ ...this.filters(), ...changes });
  }

  protected clear(): void {
    this.search.set('');
    this.open({ ...NO_FILTERS, tab: this.filters().tab });
  }

  /** A city of the open list filters it; another place ("Sahara") is looked for in the texts. */
  protected pickDestination(name: string): void {
    const city = this.choices()?.cities?.find((c) => plain(c.value) === plain(name))?.value;
    if (city) return this.open({ ...NO_FILTERS, tab: this.filters().tab, city });
    this.open({ ...NO_FILTERS, tab: this.hasSearch() ? this.filters().tab : 'experiences', q: name });
  }

  protected isPicked(name: string): boolean {
    return [this.filters().city, this.filters().q].some((v) => !!v && plain(v) === plain(name));
  }

  protected openDrawer(): void {
    this.drawerOpen.set(true);
    this.drawer()?.nativeElement.showModal();
  }

  protected closeDrawer(): void {
    this.drawer()?.nativeElement.close();
  }

  private open(filters: MarketplaceFilters): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: writeFilters(filters), scroll: 'manual' });
  }

  private fetch(page: number) {
    const query = { ...toQuery(this.filters()), page, limit: PAGE_SIZE };
    switch (this.filters().tab) {
      case 'experiences': return this.catalog.experiences(query);
      case 'guides': return this.catalog.guides(query);
      case 'products': return this.catalog.products(query);
      default: return this.catalog.artisans(query);
    }
  }

  private loadChoices(tab: MarketplaceTab): void {
    // The products' filters are fixed lists.
    if (tab === 'products' || this.allChoices()[tab]) return;
    this.catalog.filterChoices(tab).subscribe({
      next: (choices) => this.allChoices.update((all) => ({ ...all, [tab]: choices })),
      // Without them the lists of choices stay hidden; the results still show.
      error: () => undefined,
    });
  }
}

/** For comparing names of places: "Fès" and "fes" are the same. */
function plain(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}
