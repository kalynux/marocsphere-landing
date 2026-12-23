import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  signal,
  computed,
  OnInit,
  OnDestroy,
  AfterViewInit,
  ElementRef,
  PLATFORM_ID,
  viewChild,
  inject,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { GlassCardDirective } from '@shared/directives/glass-card.directive';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageSwitcherComponent } from '@shared/components/language-switcher/language-switcher';
import { DEFAULT_IMAGE, SITE_ORIGIN, SeoService } from '@core/seo/seo.service';
import { CatalogService } from '@core/services/catalog.service';
import { PlatformReview } from '@core/models/engagement';

/** A testimonial card: an approved review of MarocSphere, or one of the defaults below. */
interface Testimonial {
  id: string;
  rating: number;
  /** A translation key for the defaults, the author's own words otherwise. */
  comment: string;
  authorName: string;
  /** A translation key. */
  authorRole: string;
}
interface LandingBlog {
  title: string;
  slug: string;
  description: string;
  image: string;
  category: string;
  author: string;
  route: string;
}

const LANDING_BLOGS: LandingBlog[] = [
  {
    title: 'Le Guide Ultime du Voyage au Maroc',
    slug: 'guide-ultime-voyage-maroc',
    route: 'blogs/guide-ultime-voyage-maroc',
    description:
      'Un guide complet et exhaustif pour préparer votre séjour au Maroc : formalités, climat, itinéraires, budget et conseils culturels.',
    image: '/images/blog/guide-ultime-voyage-maroc.jpg',
    category: 'Guide général',
    author: 'MarocSphere',
  },
  {
    title: 'Les Meilleurs Sites Touristiques à Découvrir au Maroc',
    slug: 'meilleurs-sites-touristiques-maroc',
    route: 'blogs/meilleurs-sites-touristiques-maroc',
    description:
      'Sélection détaillée des plus beaux lieux à visiter : médinas, désert, montagnes, plages et sites historiques classés.',
    image: '/images/blog/sites-touristiques-maroc.jpg',
    category: 'Tourisme',
    author: 'MarocSphere',
  },
  {
    title: 'Comment Choisir la Meilleure Agence de Voyage au Maroc',
    slug: 'choisir-agence-voyage-maroc',
    route: 'blogs/choisir-agence-voyage-maroc',
    description:
      'Critères détaillés pour sélectionner une agence fiable, vérifier les avis, comparer les offres et éviter les arnaques.',
    image: '/images/blog/agence-voyage-maroc.jpg',
    category: 'Agences',
    author: 'MarocSphere',
  },
  {
    title: "Circuits Personnalisés : L'Art du Voyage sur Mesure",
    slug: 'circuits-personnalises-maroc',
    route: 'blogs/circuits-personnalises-maroc',
    description:
      'Pourquoi opter pour un circuit sur mesure ? Flexibilité, authenticité, expériences uniques et itinéraire 100% personnalisé.',
    image: '/images/blog/circuits-personnalises.jpg',
    category: 'Circuits',
    author: 'MarocSphere',
  },
  {
    title: 'Voyager au Maroc avec un Budget Serré',
    slug: 'voyage-maroc-budget',
    route: 'blogs/voyage-maroc-budget',
    description:
      'Astuces économiques pour profiter du Maroc sans se ruiner : hébergements bon marché, transport, repas et activités abordables.',
    image: '/images/blog/budget-maroc.jpg',
    category: 'Budget',
    author: 'MarocSphere',
  },
  {
    title: 'Voyage au Maroc en Famille',
    slug: 'voyage-maroc-famille',
    route: 'blogs/voyage-maroc-famille',
    description:
      'Le Maroc est une destination idéale pour les familles : activités pour enfants, hôtels familiaux, sécurité et conseils pratiques.',
    image: '/images/blog/famille-maroc.jpg',
    category: 'Famille',
    author: 'MarocSphere',
  },
  {
    title: 'Voyage de Noces au Maroc',
    slug: 'voyage-noces-maroc',
    route: 'blogs/voyage-noces-maroc',
    description:
      'Lune de miel au Maroc : hôtels de charme, dîners romantiques, excursions en amoureux et paysages envoûtants.',
    image: '/images/blog/noces-maroc.jpg',
    category: 'Noces',
    author: 'MarocSphere',
  },
  {
    title: 'Road Trip au Maroc : Itinéraires et Conseils',
    slug: 'road-trip-maroc',
    route: 'blogs/road-trip-maroc',
    description:
      'Planifiez votre road trip au Maroc : itinéraires détaillés, location de voiture, sécurité routière et étapes incontournables.',
    image: '/images/blog/road-trip-maroc.jpg',
    category: 'Transport',
    author: 'MarocSphere',
  },
  {
    title: 'Location de Voiture au Maroc : Guide Pratique',
    slug: 'location-voiture-maroc',
    route: 'blogs/location-voiture-maroc',
    description:
      "Tout ce qu'il faut savoir pour louer une voiture au Maroc : documents, assurances, agences, prix et pièges à éviter.",
    image: '/images/blog/location-voiture-maroc.jpg',
    category: 'Transport',
    author: 'MarocSphere',
  },
  {
    title: 'Voyager en Train au Maroc (ONCF)',
    slug: 'train-maroc',
    route: 'blogs/train-maroc',
    description:
      'Le train est un mode de transport sûr et confortable au Maroc : réseau, TGV, tarifs, réservation et conseils voyageurs.',
    image: '/images/blog/train-maroc.jpg',
    category: 'Transport',
    author: 'MarocSphere',
  },
  {
    title: 'Meilleurs Hôtels et Riads au Maroc',
    slug: 'meilleurs-hotels-riads-maroc',
    route: 'blogs/meilleurs-hotels-riads-maroc',
    description:
      "Sélection des meilleurs hébergements : riads traditionnels, hôtels de luxe, auberges et maisons d'hôtes.",
    image: '/images/blog/hotels-riads-maroc.jpg',
    category: 'Hébergement',
    author: 'MarocSphere',
  },
  {
    title: 'Hébergement Insolite au Maroc',
    slug: 'hebergement-insolite-maroc',
    route: 'blogs/hebergement-insolite-maroc',
    description:
      'Sortez des sentiers battus : tentes berbères, dômes dans le désert, cabanes dans les arbres et écolodges.',
    image: '/images/blog/hebergement-insolite-maroc.jpg',
    category: 'Hébergement',
    author: 'MarocSphere',
  },
  {
    title: 'Gastronomie Marocaine : Plats et Restaurants',
    slug: 'gastronomie-marocaine',
    route: 'blogs/gastronomie-marocaine',
    description:
      'Découvrez les plats incontournables, les épices, les traditions culinaires et les meilleures adresses de restaurants.',
    image: '/images/blog/gastronomie-maroc.jpg',
    category: 'Gastronomie',
    author: 'MarocSphere',
  },
  {
    title: 'Médina de Marrakech : Shopping et Souks',
    slug: 'medina-marrakech-shopping',
    route: 'blogs/medina-marrakech-shopping',
    description:
      'Guide complet pour naviguer dans les souks de Marrakech : artisanat, tapis, cuir, épices et art de la négociation.',
    image: '/images/blog/souk-marrakech.jpg',
    category: 'Shopping',
    author: 'MarocSphere',
  },
  {
    title: "Randonnées et Trekking dans l'Atlas Marocain",
    slug: 'randonnee-trekking-atlas',
    route: 'blogs/randonnee-trekking-atlas',
    description:
      'Des randonnées faciles aux ascensions difficiles : itinéraires, guides, équipement et meilleures saisons.',
    image: '/images/blog/randonnee-atlas.jpg',
    category: 'Aventure',
    author: 'MarocSphere',
  },
  {
    title: 'Séjour au Sahara : Merzouga et Erg Chebbi',
    slug: 'sejour-sahara-merzouga',
    route: 'blogs/sejour-sahara-merzouga',
    description:
      'Vivez une expérience unique dans le désert marocain : dunes, dromadaires, nuits sous les étoiles et camps berbères.',
    image: '/images/blog/sahara-merzouga.jpg',
    category: 'Désert',
    author: 'MarocSphere',
  },
  {
    title: 'Villes Impériales du Maroc',
    slug: 'villes-imperiales-maroc',
    route: 'blogs/villes-imperiales-maroc',
    description:
      "Marrakech, Fès, Meknès et Rabat : découvrez les quatre villes impériales, berceaux de l'histoire marocaine.",
    image: '/images/blog/villes-imperiales.jpg',
    category: 'Culture',
    author: 'MarocSphere',
  },
  {
    title: 'Traditions et Culture Marocaine',
    slug: 'traditions-culture-maroc',
    route: 'blogs/traditions-culture-maroc',
    description:
      "Comprendre les coutumes, l'étiquette, la religion, les fêtes et le mode de vie des Marocains pour un voyage respectueux.",
    image: '/images/blog/culture-maroc.jpg',
    category: 'Culture',
    author: 'MarocSphere',
  },
  {
    title: 'Sécurité au Maroc : Conseils aux Voyageurs',
    slug: 'securite-maroc',
    route: 'blogs/securite-maroc',
    description:
      'Le Maroc est un pays sûr, mais voici les recommandations pour éviter les arnaques, les vols et les situations dangereuses.',
    image: '/images/blog/securite-maroc.jpg',
    category: 'Sécurité',
    author: 'MarocSphere',
  },
  {
    title: 'Voyager en Solo au Maroc : Conseils pour les Indépendants',
    slug: 'voyage-solo-maroc',
    route: 'blogs/voyage-solo-maroc',
    description:
      'Astuces et recommandations pour les voyageurs seuls au Maroc : sécurité, rencontres, itinéraires et autonomie.',
    image: '/images/blog/voyage-solo-maroc.jpg',
    category: 'Solo',
    author: 'MarocSphere',
  },
  {
    title: 'The Hidden Soul of Marrakech',
    slug: 'hiddensoulofmarrakech',
    route: 'blogs/hiddensoulofmarrakech',
    description:
      "Beyond the rush of the souks, a quieter city unfolds:through courtyard light, maker's hands, and the rituals that give the Red City its pulse.",
    image:
      '/images/blog/marrakech-hero.png',
    category: 'Hidden Marrakech',
    author: 'Leïla Bennani',
  },
];

const DEFAULT_REVIEW_ROLE_KEY = 'LANDING_PAGE.TESTIMONIALS_DEFAULT_ROLE';

const ROLE_KEYS: Record<string, string> = {
  ARTISAN: 'SIGNUP.ROLE_ARTISAN',
  GUIDE: 'LANDING_PAGE.TESTIMONIALS_ROLE_GUIDE',
};

function toTestimonial(review: PlatformReview): Testimonial {
  return {
    id: review.id,
    rating: review.rating,
    comment: review.comment ?? '',
    authorName: review.authorName,
    authorRole: ROLE_KEYS[review.role] ?? DEFAULT_REVIEW_ROLE_KEY,
  };
}

// No stand-in testimonials: the section shows approved reviews only, and stays hidden until
// there is one. Reviews load in the browser, so an approval shows without a new build.

@Component({
  selector: 'app-landing-page',
  imports: [
    FormsModule,
    RouterModule,
    GlassCardDirective,
    TranslatePipe,
    LanguageSwitcherComponent,
  ],
  templateUrl: './landing-page.html',
  styleUrls: ['./swipers.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class LandingPage implements OnInit, OnDestroy, AfterViewInit {
  Math = Math;
  showAllServices = signal(false);

  // Auto-Slideshow State
  heroSlides = [
    '/images/Casbah Ait Benhaddou, Morocco Stock Image - Image….jpg', // kasbah
    '/images/Entrée Magique d’un Riad Marocain à Marrakech _ Élégance Intemporelle.jpg', // arch/flowers
    '/images/Men walking through Moroccan desert.jpg', // desert camp
  ];
  activeSlideIndex = signal(0);
  private heroSlideTimer: any;

  // Stats signals for animated count-ups
  statsGuides = signal(0);
  statsArtisans = signal(0);
  statsCities = signal(0);
  statsItineraries = signal(0);
  private hasAnimatedStats = false;

  // Blog category groups: umbrella id → subcategories (as stored in blogs.json)
  private readonly categoryGroups: Record<string, string[]> = {
    explore: ['Tourisme', 'Circuits', 'Aventure', 'Désert', 'Culture'],
    plan: ['Guide général', 'Budget', 'Transport', 'Sécurité', 'Agences'],
    stay: ['Hébergement', 'Gastronomie', 'Shopping', 'Famille'],
    special: ['Noces', 'Solo'],
  };

  private readonly umbrellaCategoryKeys: Record<string, string> = {
    all: 'LANDING_PAGE.BLOGS_FILTER_ALL',
    explore: 'LANDING_PAGE.BLOGS_FILTER_EXPLORE',
    plan: 'LANDING_PAGE.BLOGS_FILTER_PLAN',
    stay: 'LANDING_PAGE.BLOGS_FILTER_STAY',
    special: 'LANDING_PAGE.BLOGS_FILTER_SPECIAL',
  };

  private readonly blogPostKeys: Record<
    string,
    { title: string; description: string; category: string }
  > = {
    'guide-ultime-voyage-maroc': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_1.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_1.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_1.CATEGORY',
    },
    'meilleurs-sites-touristiques-maroc': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_2.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_2.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_2.CATEGORY',
    },
    'choisir-agence-voyage-maroc': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_3.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_3.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_3.CATEGORY',
    },
    'circuits-personnalises-maroc': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_4.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_4.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_4.CATEGORY',
    },
    'voyage-maroc-budget': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_5.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_5.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_5.CATEGORY',
    },
    'voyage-maroc-famille': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_6.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_6.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_6.CATEGORY',
    },
    'voyage-noces-maroc': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_7.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_7.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_7.CATEGORY',
    },
    'road-trip-maroc': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_8.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_8.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_8.CATEGORY',
    },
    'location-voiture-maroc': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_9.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_9.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_9.CATEGORY',
    },
    'train-maroc': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_10.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_10.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_10.CATEGORY',
    },
    'meilleurs-hotels-riads-maroc': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_11.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_11.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_11.CATEGORY',
    },
    'hebergement-insolite-maroc': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_12.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_12.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_12.CATEGORY',
    },
    'gastronomie-marocaine': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_13.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_13.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_13.CATEGORY',
    },
    'medina-marrakech-shopping': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_14.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_14.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_14.CATEGORY',
    },
    'randonnee-trekking-atlas': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_15.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_15.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_15.CATEGORY',
    },
    'sejour-sahara-merzouga': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_16.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_16.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_16.CATEGORY',
    },
    'villes-imperiales-maroc': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_17.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_17.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_17.CATEGORY',
    },
    'traditions-culture-maroc': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_18.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_18.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_18.CATEGORY',
    },
    'securite-maroc': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_19.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_19.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_19.CATEGORY',
    },
    'voyage-solo-maroc': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_20.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_20.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_20.CATEGORY',
    },
    'ai-reshaping-personalized-travel': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_21.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_21.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_21.CATEGORY',
    },
    'traceable-artisan-commerce': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_22.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_22.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_22.CATEGORY',
    },
    'new-generation-certified-guides': {
      title: 'LANDING_PAGE.BLOGS_POSTS.POST_23.TITLE',
      description: 'LANDING_PAGE.BLOGS_POSTS.POST_23.DESCRIPTION',
      category: 'LANDING_PAGE.BLOGS_POSTS.POST_23.CATEGORY',
    },
  };

  selectedBlogCategory = signal('all');
  blogCurrentIndex = signal(0);
  blogs = signal<LandingBlog[]>(LANDING_BLOGS);

  blogUmbrellaCategories = computed(() => {
    return ['all', ...Object.keys(this.categoryGroups)];
  });

  umbrellaCategoryKey(id: string): string {
    return this.umbrellaCategoryKeys[id] ?? id;
  }

  private blogCategoryToUmbrella(cat: string): string {
    for (const [id, subs] of Object.entries(this.categoryGroups)) {
      if (subs.some((s) => s.toLowerCase() === cat.toLowerCase())) return id;
    }
    return 'all';
  }

  blogTitleKey(blog: LandingBlog): string {
    return this.blogPostKeys[blog.slug]?.title ?? blog.title;
  }

  blogDescriptionKey(blog: LandingBlog): string {
    return this.blogPostKeys[blog.slug]?.description ?? blog.description;
  }

  blogCategoryKey(blog: LandingBlog): string {
    return this.blogPostKeys[blog.slug]?.category ?? blog.category;
  }

  filteredBlogs = computed(() => {
    const selected = this.selectedBlogCategory();
    const allBlogs = this.blogs();
    if (selected === 'all') return allBlogs;
    return allBlogs.filter((blog) => this.blogCategoryToUmbrella(blog.category) === selected);
  });

  // Craft Passport : category groups (derived from actual product categories)
  private readonly craftCategoryGroups: Record<string, string[]> = {
    architecture: ['ARCHITECTURAL HERITAGE', 'BERBER HERITAGE', 'ILLUMINATED WOOD'],
    ceramics: ['CERAMICS OF FEZ', 'BERBER COLLECTION', 'AMAZIGH CERAMICS', 'TRIBAL CERAMICS'],
    woodwork: [
      'MASTER WOODWORK',
      'INLAY MASTERWORK',
      'ATLAS CEDAR',
      'THUYA OF ESSAOUIRA',
      'MARQUETRY ART',
      'INLAY COLLECTION',
      'PAINTED WOOD',
      'CALLIGRAPHY INLAY',
      'PRECIOUS BOXES',
    ],
    metalwork: [
      'NOMAD COLLECTION',
      'LUXURY COLLECTION',
      'LIGHT & METAL',
      'TALISMAN CRAFT',
      'TEA RITUAL',
      'GLASS & SILVER',
    ],
  };

  craftCategoryIds = ['all', 'architecture', 'ceramics', 'woodwork', 'berber', 'metalwork'];
  selectedCraftCategory = signal<string>('all');

  craftCategoryLabels: Record<string, string> = {
    all: 'LANDING_PAGE.CRAFT_FILTER_ALL',
    architecture: 'LANDING_PAGE.CRAFT_FILTER_ARCHITECTURE',
    ceramics: 'LANDING_PAGE.CRAFT_FILTER_CERAMICS',
    woodwork: 'LANDING_PAGE.CRAFT_FILTER_WOODWORK',
    berber: 'LANDING_PAGE.CRAFT_FILTER_BERBER',
    metalwork: 'LANDING_PAGE.CRAFT_FILTER_METALWORK',
  };

  setCraftCategory(cat: string): void {
    this.selectedCraftCategory.set(cat);
    const el = this.craftTrack()?.nativeElement;
    if (el) el.scrollTo({ left: 0, behavior: 'smooth' });
    this.scrollProgress.set(0);
  }

  filteredExperiences = computed(() => {
    const cat = this.selectedCraftCategory();
    if (cat === 'all') return this.experiences;
    if (cat === 'berber') {
      return this.experiences.filter((e) => e.categoryKey.includes('BERBER'));
    }
    const keywords = this.craftCategoryGroups[cat] ?? [];
    return this.experiences.filter((e) => keywords.some((kw) => e.categoryKey.includes(kw)));
  });

  /* ── Craft Carousel scroll-track state ── */
  craftTrack = viewChild<ElementRef<HTMLElement>>('craftTrack');
  scrollProgress = signal(0);
  private onCraftScroll: (() => void) | null = null;

  craftTrackScrollLeft(): void {
    const el = this.craftTrack()?.nativeElement;
    if (!el) return;
    el.scrollBy({ left: -(el.clientWidth * 0.8), behavior: 'smooth' });
  }

  craftTrackScrollRight(): void {
    const el = this.craftTrack()?.nativeElement;
    if (!el) return;
    el.scrollBy({ left: el.clientWidth * 0.8, behavior: 'smooth' });
  }

  private initCraftScrollObserver(): void {
    const el = this.craftTrack()?.nativeElement;
    if (!el) return;
    const update = () => {
      const maxScroll = el.scrollWidth - el.clientWidth;
      this.scrollProgress.set(maxScroll > 0 ? el.scrollLeft / maxScroll : 0);
    };
    this.onCraftScroll = update;
    el.addEventListener('scroll', update, { passive: true });
    update();
  }

  // Experiences wishlist
  wishlist = signal<Record<string, boolean>>({});

  // Interactive map experiences
  selectedExperienceId = signal<string>('prod-1');
  experiences = [
    {
      id: 'prod-1',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_1.TITLE',
      categoryKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_1.CATEGORY',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_1.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_1.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_1.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_1.PRICE',
      rating: '4.9',
      image: '/artisan-products/traditional-window.jpeg',
    },
    {
      id: 'prod-2',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_2.TITLE',
      categoryKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_2.CATEGORY',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_2.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_2.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_2.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_2.PRICE',
      rating: '4.8',
      image: '/artisan-products/fez-plate.jpeg',
    },
    {
      id: 'prod-3',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_3.TITLE',
      categoryKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_3.CATEGORY',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_3.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_3.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_3.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_3.PRICE',
      rating: '4.9',
      image: '/artisan-products/carved-window-door.jpeg',
    },
    {
      id: 'prod-4',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_4.TITLE',
      categoryKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_4.CATEGORY',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_4.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_4.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_4.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_4.PRICE',
      rating: '4.7',
      image: '/artisan-products/amazigh-vases.jpeg',
    },
    {
      id: 'prod-5',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_5.TITLE',
      categoryKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_5.CATEGORY',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_5.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_5.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_5.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_5.PRICE',
      rating: '4.8',
      image: '/artisan-products/copper-vases.jpeg',
    },
    {
      id: 'prod-6',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_6.TITLE',
      categoryKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_6.CATEGORY',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_6.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_6.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_6.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_6.PRICE',
      rating: '4.9',
      image: '/artisan-products/bone-inlay-vases.jpeg',
    },
    {
      id: 'prod-7',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_7.TITLE',
      categoryKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_7.CATEGORY',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_7.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_7.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_7.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_7.PRICE',
      rating: '4.9',
      image: '/artisan-products/amazigh-door.jpeg',
    },
    {
      id: 'prod-8',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_8.TITLE',
      categoryKey: 'AMAZIGH CERAMICS',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_8.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_8.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_8.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_8.PRICE',
      rating: '4.8',
      image: '/images/lot1.jpeg',
    },
    {
      id: 'prod-9',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_9.TITLE',
      categoryKey: 'TRIBAL CERAMICS',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_9.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_9.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_9.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_9.PRICE',
      rating: '4.9',
      image: '/images/lot2.jpeg',
    },
    {
      id: 'prod-10',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_10.TITLE',
      categoryKey: 'INLAY MASTERWORK',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_10.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_10.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_10.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_10.PRICE',
      rating: '4.9',
      image: '/images/lot3.jpeg',
    },
    {
      id: 'prod-11',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_11.TITLE',
      categoryKey: 'ATLAS CEDAR',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_11.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_11.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_11.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_11.PRICE',
      rating: '4.7',
      image: '/images/lot4.jpeg',
    },
    {
      id: 'prod-12',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_12.TITLE',
      categoryKey: 'BERBER LEATHER CRAFT',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_12.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_12.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_12.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_12.PRICE',
      rating: '4.6',
      image: '/images/lot5.jpeg',
    },
    {
      id: 'prod-13',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_13.TITLE',
      categoryKey: 'THUYA OF ESSAOUIRA',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_13.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_13.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_13.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_13.PRICE',
      rating: '4.8',
      image: '/images/lot6.jpeg',
    },
    {
      id: 'prod-14',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_14.TITLE',
      categoryKey: 'ILLUMINATED WOOD',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_14.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_14.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_14.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_14.PRICE',
      rating: '4.7',
      image: '/images/lot7.jpeg',
    },
    {
      id: 'prod-15',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_15.TITLE',
      categoryKey: 'MARQUETRY ART',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_15.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_15.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_15.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_15.PRICE',
      rating: '4.7',
      image: '/images/lot8.jpeg',
    },
    {
      id: 'prod-16',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_16.TITLE',
      categoryKey: 'INLAY COLLECTION',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_16.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_16.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_16.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_16.PRICE',
      rating: '4.8',
      image: '/images/lot9.jpeg',
    },
    {
      id: 'prod-17',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_17.TITLE',
      categoryKey: 'INLAY COLLECTION',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_17.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_17.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_17.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_17.PRICE',
      rating: '4.7',
      image: '/images/lot10.jpeg',
    },
    {
      id: 'prod-18',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_18.TITLE',
      categoryKey: 'ARCHITECTURAL HERITAGE',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_18.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_18.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_18.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_18.PRICE',
      rating: '4.8',
      image: '/images/lot11.jpeg',
    },
    {
      id: 'prod-19',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_19.TITLE',
      categoryKey: 'BERBER WEAVING',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_19.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_19.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_19.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_19.PRICE',
      rating: '4.9',
      image: '/images/lot12.jpeg',
    },
    {
      id: 'prod-20',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_20.TITLE',
      categoryKey: 'PAINTED WOOD',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_20.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_20.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_20.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_20.PRICE',
      rating: '4.6',
      image: '/images/lot13.jpeg',
    },
    {
      id: 'prod-21',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_21.TITLE',
      categoryKey: 'LIGHT & METAL',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_21.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_21.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_21.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_21.PRICE',
      rating: '4.8',
      image: '/images/lot14.jpeg',
    },
    {
      id: 'prod-22',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_22.TITLE',
      categoryKey: 'TALISMAN CRAFT',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_22.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_22.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_22.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_22.PRICE',
      rating: '4.7',
      image: '/images/lot15.jpeg',
    },
    {
      id: 'prod-23',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_23.TITLE',
      categoryKey: 'TEA RITUAL',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_23.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_23.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_23.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_23.PRICE',
      rating: '4.8',
      image: '/images/lot16.jpeg',
    },
    {
      id: 'prod-24',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_24.TITLE',
      categoryKey: 'GLASS & SILVER',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_24.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_24.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_24.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_24.PRICE',
      rating: '4.7',
      image: '/images/lot17.jpeg',
    },
    {
      id: 'prod-25',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_25.TITLE',
      categoryKey: 'CALLIGRAPHY INLAY',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_25.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_25.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_25.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_25.PRICE',
      rating: '4.9',
      image: '/images/lot18.jpeg',
    },
    {
      id: 'prod-26',
      titleKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_26.TITLE',
      categoryKey: 'PRECIOUS BOXES',
      navLabelKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_26.NAV_LABEL',
      descriptionKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_26.DESCRIPTION',
      materialKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_26.MATERIAL',
      priceKey: 'LANDING_PAGE.FEATURED_PRODUCTS.PROD_26.PRICE',
      rating: '4.8',
      image: '/images/lot19.jpeg',
    },
  ];

  get selectedExperience() {
    return this.experiences.find((e) => e.id === this.selectedExperienceId())!;
  }

  selectExperience(id: string): void {
    this.selectedExperienceId.set(id);
  }

  // Custom Testimonials auto-rotation with progress bar
  private readonly catalog = inject(CatalogService);
  testimonials = signal<Testimonial[]>([]);
  averageRating = computed(() => {
    const reviews = this.testimonials();
    if (reviews.length === 0) return 0;
    const total = reviews.reduce((sum, review) => sum + (Number(review.rating) || 0), 0);
    return Math.round((total / reviews.length) * 10) / 10;
  });
  reviewCount = computed(() => this.testimonials().length);
  currentTestimonialIndex = signal(0);
  testimonialProgress = signal(0);
  isTestimonialPaused = false;
  private testimonialTimer: any;
  private progressTimer: any;

  // Newsletter Success State

  // Sticky navbar state
  isScrolled = signal(false);

  // ─── Services Section: Editorial Motion (reveal, row drift, show-more) ───
  private isTouchDevice = false;
  private prefersReducedMotion = false;
  private servicesSection = viewChild<ElementRef<HTMLElement>>('servicesSection');
  private extraGrid = viewChild<ElementRef<HTMLElement>>('extraGrid');
  private servicesRevealObserver: IntersectionObserver | null = null;
  private serviceCards: HTMLElement[] = [];
  private parallaxActive = false;
  private parallaxRaf = 0;
  private onParallaxScroll = (): void => {
    if (this.parallaxRaf) return;
    this.parallaxRaf = requestAnimationFrame(() => {
      this.parallaxRaf = 0;
      this.updateServiceParallax();
    });
  };
  private isServicesToggling = false;

  // References to DOM elements
  private statsSection = viewChild<ElementRef>('statsSection');
  private craftScrollCleanup: (() => void) | null = null;

  private readonly isBrowser: boolean = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly seo = inject(SeoService);

  ngOnInit(): void {
    // Home page metadata + structured data (works during SSR so crawlers see it
    // in the raw HTML). Only the homepage itself, never member pages.
    this.seo.apply({
      title: 'MarocSphere : Voyages authentiques au Maroc',
      description:
        'MarocSphere connecte les voyageurs aux guides certifiés, artisans, hébergements (hôtels, riads) et expériences authentiques du Maroc : circuits personnalisés, artisanat traçable, désert du Sahara, Atlas et villes impériales.',
      path: '/',
      type: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'TouristDestination',
        name: 'Maroc',
        description:
          'Destination touristique du Maroc : Marrakech, Fès, villes impériales, désert du Sahara (Merzouga, Erg Chebbi), montagnes de l’Atlas et côtes atlantiques.',
        url: SITE_ORIGIN,
        image: DEFAULT_IMAGE,
        touristType: ['Culture', 'Aventure', 'Gastronomie', 'Désert', 'Patrimoine'],
      },
    });

    if (!this.isBrowser) {
      return;
    }

    // Detect touch device and reduced-motion preference
    this.isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    window.addEventListener('scroll', this.onScrollListener);

    // Mouse micro-interactions for hero (Morocco text, palms)
    if (!this.isTouchDevice && !this.prefersReducedMotion) {
      document.addEventListener('mousemove', this.onHeroMouseMove);
    }

    this.loadReviews();

    // 1. Start Auto-Slideshow Timer (5s)
    this.heroSlideTimer = setInterval(() => {
      this.activeSlideIndex.update((idx) => (idx + 1) % this.heroSlides.length);
    }, 5000);

    // 2. Start Testimonial Auto-Rotation
    this.startTestimonialTimer();
  }

  ngAfterViewInit(): void {
    // Start observing stats and scrolling reveals on browser side
    if (this.isBrowser && 'IntersectionObserver' in window) {
      // Hero entrance animation
      requestAnimationFrame(() => {
        setTimeout(() => {
          document.querySelector('.hero-landing')?.classList.add('hero-loaded');
        }, 150);
      });

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !this.hasAnimatedStats) {
              this.animateStats();
              this.hasAnimatedStats = true;
            }
          });
        },
        { threshold: 0.1 },
      );

      const statsEl = this.statsSection();
      if (statsEl) {
        observer.observe(statsEl.nativeElement);
      }

      // Staggered reveals observer
      const revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('visible');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.05, rootMargin: '0px 0px -50px 0px' },
      );

      document.querySelectorAll('.reveal-on-scroll').forEach((el) => {
        revealObserver.observe(el);
      });

      // Init craft carousel scroll observer after DOM settles
      setTimeout(() => this.initCraftScrollObserver(), 200);
    }

    // Services section: staggered reveal + gentle row drift
    // (handles its own reduced-motion / no-IntersectionObserver fallbacks)
    if (typeof window !== 'undefined') {
      this.initServicesMotion();
    }
  }

  ngOnDestroy(): void {
    if (this.heroSlideTimer) clearInterval(this.heroSlideTimer);
    if (this.testimonialTimer) clearInterval(this.testimonialTimer);
    if (this.progressTimer) clearInterval(this.progressTimer);
    if (typeof window !== 'undefined') {
      if (this.isBrowser) {
        window.removeEventListener('scroll', this.onScrollListener);
        document.removeEventListener('mousemove', this.onHeroMouseMove);
        if (this.parallaxActive) {
          window.removeEventListener('scroll', this.onParallaxScroll);
          window.removeEventListener('resize', this.onParallaxScroll);
        }
        if (this.parallaxRaf) cancelAnimationFrame(this.parallaxRaf);
      }
      if (this.servicesRevealObserver) {
        this.servicesRevealObserver.disconnect();
        this.servicesRevealObserver = null;
      }
      // Clean up craft carousel scroll listener
      if (this.onCraftScroll) {
        const el = this.craftTrack()?.nativeElement;
        if (el) el.removeEventListener('scroll', this.onCraftScroll);
      }
    }
  }

  toggleServices(): void {
    if (this.isServicesToggling) return;
    const grid = this.extraGrid()?.nativeElement;
    if (!grid || this.prefersReducedMotion) {
      this.showAllServices.update((v) => !v);
      return;
    }

    if (this.showAllServices()) {
      // Collapse: fade cards out first, then remove them from layout
      this.isServicesToggling = true;
      grid.classList.add('is-collapsing');
      window.setTimeout(() => {
        this.showAllServices.set(false);
        grid.classList.remove('is-collapsing');
        this.isServicesToggling = false;
      }, 200);
    } else {
      // Expand: paint the grid, then stagger the extra cards in
      this.isServicesToggling = true;
      this.showAllServices.set(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          grid.classList.add('is-expanded');
          this.isServicesToggling = false;
        });
      });
      // Clear the entrance animation once finished so hover transforms work
      window.setTimeout(() => grid.classList.remove('is-expanded'), 350 + 4 * 70 + 120);
    }
  }

  // ─── Services Section: Scroll Reveal + Row Drift ───

  private initServicesMotion(): void {
    const section = this.servicesSection()?.nativeElement;
    if (!section) return;

    const header = section.querySelector<HTMLElement>('.services-header-reveal');
    const cards = Array.from(
      section.querySelectorAll<HTMLElement>('.services-grid--main .service-card'),
    );
    this.serviceCards = cards;

    const revealInstantly = () => {
      header?.classList.add('is-revealed');
      cards.forEach((card) => card.classList.add('is-revealed', 'reveal-done'));
    };

    if (this.prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealInstantly();
      return;
    }

    this.servicesRevealObserver = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        this.servicesRevealObserver?.disconnect();
        this.servicesRevealObserver = null;

        header?.classList.add('is-revealed');
        cards.forEach((card) => {
          card.addEventListener('animationend', () => card.classList.add('reveal-done'), {
            once: true,
          });
          card.classList.add('is-revealed');
        });
        // Safety net in case an animationend event is missed
        window.setTimeout(
          () => cards.forEach((card) => card.classList.add('reveal-done')),
          560 + cards.length * 80 + 150,
        );

        this.maybeEnableParallax();
      },
      { threshold: 0.15, rootMargin: '0px 0px -60px 0px' },
    );

    this.servicesRevealObserver.observe(section);
  }

  private maybeEnableParallax(): void {
    if (this.prefersReducedMotion || typeof window === 'undefined') return;
    // Desktop only: wide viewport, fine pointer, hover capable
    const desktop = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
    if (!desktop.matches) return;

    this.parallaxActive = true;
    window.addEventListener('scroll', this.onParallaxScroll, { passive: true });
    window.addEventListener('resize', this.onParallaxScroll, { passive: true });
    this.updateServiceParallax();
  }

  private updateServiceParallax(): void {
    if (!this.parallaxActive) return;
    const section = this.servicesSection()?.nativeElement;
    if (!section) return;

    const rect = section.getBoundingClientRect();
    const viewportH = window.innerHeight || 1;
    // Skip work while the section is far off-screen
    if (rect.bottom < -160 || rect.top > viewportH + 160) return;

    const total = viewportH + rect.height;
    const progress = Math.min(1, Math.max(0, (viewportH - rect.top) / total));
    const drift = (progress - 0.5) * 24; // ±12px maximum

    for (const card of this.serviceCards) {
      const index = Number(card.style.getPropertyValue('--card-index')) || 0;
      const direction = index < 4 ? -1 : 1; // row 1 drifts up, row 2 drifts down
      card.style.setProperty('--scroll-shift', `${(drift * direction).toFixed(2)}px`);
    }
  }

  // Scroll Listener : navbar glass + hero parallax
  private onScrollListener = (): void => {
    if (typeof window !== 'undefined') {
      const scrollY = window.scrollY;
      this.isScrolled.set(scrollY > 40);

      // Navbar glass effect
      const nav = document.querySelector('.hero-nav');
      if (nav) {
        nav.classList.toggle('hero-nav--scrolled', scrollY > 40);
      }

      // Hero parallax : bg image moves slower than scroll
      if (scrollY < window.innerHeight) {
        const heroBg = document.querySelector('.hero-bg') as HTMLElement | null;
        if (heroBg) {
          heroBg.style.transform = `translateY(${scrollY * 0.22}px)`;
        }
      }
    }
  };

  // Mouse micro-interactions : Morocco text + palm leaves react to cursor
  private onHeroMouseMove = (e: MouseEvent): void => {
    const morocco = document.querySelector('.hero-morocco-text span') as HTMLElement | null;
    const palmLeft = document.querySelector('.hero-atmo__palm--left') as HTMLElement | null;
    const palmRight = document.querySelector('.hero-atmo__palm--right') as HTMLElement | null;

    const x = (e.clientX / window.innerWidth - 0.5) * 2;
    const y = (e.clientY / window.innerHeight - 0.5) * 2;

    if (morocco) {
      morocco.style.transform = `translate(${x * 8}px, ${y * 4}px)`;
    }
    if (palmLeft) {
      palmLeft.style.transform = `rotate(${-2 + x * 3}deg)`;
    }
    if (palmRight) {
      palmRight.style.transform = `rotate(${2 + x * -3}deg)`;
    }
  };

  // (Parallax Handlers Removed)

  // Stats Count-Up Animation
  private animateStats(): void {
    const duration = 1500;
    const intervalTime = 30;
    const steps = duration / intervalTime;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      const progress = step / steps;

      // Easing curve (easeOutQuad)
      const ease = progress * (2 - progress);

      this.statsGuides.set(Math.floor(ease * 320));
      this.statsArtisans.set(Math.floor(ease * 180));
      this.statsCities.set(Math.floor(ease * 24));
      this.statsItineraries.set(Math.floor(ease * 12)); // Animate up to 12 (k)

      if (step >= steps) {
        this.statsGuides.set(320);
        this.statsArtisans.set(180);
        this.statsCities.set(24);
        this.statsItineraries.set(12);
        clearInterval(timer);
      }
    }, intervalTime);
  }

  // Blog category updates
  setBlogCategory(category: string): void {
    this.selectedBlogCategory.set(category);
    this.blogCurrentIndex.set(0);
  }

  private loadReviews(): void {
    this.catalog.platformReviews({ limit: 12 }).subscribe({
      next: (page) => {
        const mapped = page.items.filter((r) => r.comment?.trim()).map(toTestimonial);
        this.testimonials.set(mapped);
      },
      // The section stays hidden: a failed request is no reason to show anything else.
      error: () => this.testimonials.set([]),
    });
  }

  nextBlog(): void {
    const max = this.filteredBlogs().length - 1;
    this.blogCurrentIndex.update((i) => Math.min(i + 1, max));
  }

  prevBlog(): void {
    this.blogCurrentIndex.update((i) => Math.max(i - 1, 0));
  }

  formatIndex(n: number): string {
    return n.toString().padStart(2, '0');
  }

  // Wishlist actions
  toggleWishlist(expId: string): void {
    this.wishlist.update((w) => ({ ...w, [expId]: !w[expId] }));
  }

  // Testimonials Slider custom logic
  startTestimonialTimer(): void {
    if (this.testimonialTimer) clearInterval(this.testimonialTimer);
    if (this.progressTimer) clearInterval(this.progressTimer);

    this.testimonialTimer = setInterval(() => {
      if (!this.isTestimonialPaused) {
        this.nextTestimonial();
      }
    }, 4000);

    // Progress bar runner
    let progress = 0;
    this.testimonialProgress.set(0);
    this.progressTimer = setInterval(() => {
      if (!this.isTestimonialPaused) {
        progress += 2.5;
        this.testimonialProgress.set(progress);
        if (progress >= 100) {
          progress = 0;
        }
      }
    }, 100);
  }

  nextTestimonial(): void {
    if (!this.testimonials().length) return;
    this.currentTestimonialIndex.update((idx) => (idx + 1) % this.testimonials().length);
    this.testimonialProgress.set(0);
    this.startTestimonialTimer();
  }

  prevTestimonial(): void {
    if (!this.testimonials().length) return;
    this.currentTestimonialIndex.update(
      (idx) => (idx - 1 + this.testimonials().length) % this.testimonials().length,
    );
    this.testimonialProgress.set(0);
    this.startTestimonialTimer();
  }

  pauseTestimonials(): void {
    this.isTestimonialPaused = true;
  }

  resumeTestimonials(): void {
    this.isTestimonialPaused = false;
  }

}
