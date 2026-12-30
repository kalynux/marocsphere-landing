/** Every amount is an integer in centimes of MAD: 45000 is 450.00 MAD. */
export type Money = number;

export const PRODUCT_CATEGORIES = [
  'TEXTILES',
  'HOME_DECOR',
  'JEWELRY',
  'POTTERY_CERAMICS',
  'LEATHERWORK',
  'METALWORK',
  'WOODWORK',
  'BEAUTY_WELLNESS',
  'FOOD_SPICES',
  'MUSICAL_INSTRUMENTS',
  'CARPETS_RUGS',
  'BASKETRY',
  'OTHER',
] as const;
/** What an artisan does: the API's codes. Not a product category. */
export const CRAFTS = [
  'CARPETS',
  'WEAVING',
  'EMBROIDERY',
  'POTTERY',
  'ZELLIGE',
  'LEATHERWORK',
  'JEWELRY',
  'WOODWORK',
  'METALWORK',
  'BASKETRY',
  'MUSICAL_INSTRUMENTS',
  'COSMETICS',
  'FOOD',
  'OTHER',
] as const;

export type Craft = (typeof CRAFTS)[number];

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const EXPERIENCE_CATEGORIES = [
  'CULTURAL',
  'ADVENTURE',
  'CULINARY',
  'NATURE',
  'WELLNESS',
  'HISTORICAL',
  'OTHER',
] as const;
export type ExperienceCategory = (typeof EXPERIENCE_CATEGORIES)[number];

export type Badge = 'NONE' | 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'MASTER_ARTISAN';

/** One size of a photo: its permanent address and its real pixels. */
export interface PhotoSize {
  url: string;
  width: number;
  height: number;
}

/** A photo in at most 480, 960 and 1600 pixels (docs/client/photos.md). */
export interface PhotoSizes {
  card: PhotoSize;
  page: PhotoSize;
  full: PhotoSize;
}

export interface ImageView {
  id: string;
  url: string;
  cover: boolean;
  /** `null` for a photo older than the sizes. */
  sizes: PhotoSizes | null;
}

/** Who makes a product. The rating is the artisan's: a product has none. */
export interface ArtisanRef {
  id: string;
  /** The names are `null` once the account is closed. */
  firstName: string | null;
  lastName: string | null;
  city: string | null;
  cooperativeName: string | null;
  ratingAverage: number;
  ratingCount: number;
}

export interface PublicSale {
  price: Money;
  currency: string;
  stock: number;
  inStock: boolean;
}

export interface PublicWorkshop {
  pricePerPerson: Money;
  currency: string;
  durationMinutes: number;
  maxParticipants: number;
  minNoticeHours: number;
  description: string | null;
  city: string | null;
}

export interface ProductCard {
  id: string;
  name: string;
  category: ProductCategory;
  coverUrl: string | null;
  coverSizes: PhotoSizes | null;
  sale: PublicSale | null;
  workshop: PublicWorkshop | null;
  sustainabilityBadge: Badge | null;
  artisan: ArtisanRef;
  publishedAt: string;
}

export interface Sustainability {
  materials: {
    mainMaterial: string | null;
    rawMaterialSource: string | null;
    materialSource: string | null;
    usesNaturalDyes: boolean;
    usesRecycledMaterials: boolean;
    usesOrganicMaterials: boolean;
    recycledMaterialPercent: number | null;
    localSourcingPercent: number | null;
    productWeightKg: number | null;
  } | null;
  production: {
    productionType: string | null;
    productionHours: number | null;
    energySource: string | null;
    usesRenewableEnergy: boolean;
    waterRecycling: boolean;
    waterUsageLiters: number | null;
    wasteRecycledPercent: number | null;
    recyclesWaste: boolean;
  } | null;
  logistics: {
    packagingType: string | null;
    transportDistanceKm: number | null;
    usesLocalSuppliers: boolean;
    usesRecycledMaterialsPractice: boolean;
  } | null;
  computed: {
    score: number;
    badge: Badge;
    carbonFootprintKg: number;
    waterUsageLiters: number;
    materialCo2: number;
    productionCo2: number;
    transportCo2: number;
    packagingCo2: number;
    assessedAt: string;
  } | null;
}

export interface PublicProduct extends Omit<ProductCard, 'sustainabilityBadge'> {
  description: string | null;
  materials: string[];
  manufacturingProcess: string | null;
  images: ImageView[];
  sustainability: Sustainability | null;
}

/** An artisan's totals over their assessed products, computed when read. */
export interface EcoSummary {
  productsAssessed: number;
  averageScore: number;
  overallBadge: Badge;
  totalCarbonSavedKg: number;
  totalWaterSavedLiters: number;
  ecoInnovationCount: number;
  ecoFriendlyProducts: number;
  totalEstimatedCo2: number;
  avgCo2PerProduct: number;
  localMaterialPercent: number;
  recycledMaterialPercent: number;
  renewableEnergyPercent: number;
}


/** Where an artisan or a guide welcomes travellers: only while they agree to show it. */
export interface VisitPoint {
  latitude: number;
  longitude: number;
  directions: string | null;
  hours: string | null;
}

export interface PublicArtisan {
  id: string;
  firstName: string;
  lastName: string;
  craftCategory: Craft | null;
  bio: string | null;
  city: string | null;
  /** `hasPage`: it can be opened; absent from an older API. */
  cooperative: { id: string; name: string; city: string | null; hasPage?: boolean } | null;
  exportEligible: boolean;
  /** Absent from an API that does not have it yet, as for guides. */
  visitPoint?: VisitPoint | null;
  ratingAverage: number;
  ratingCount: number;
}

export interface PublicGuide {
  id: string;
  firstName: string;
  lastName: string;
  bio: string | null;
  city: string | null;
  languages: string[];
  specialties: string[];
  yearsOfExperience: number | null;
  privateTour: {
    pricePerHour: Money;
    currency: string;
    minHours: number;
    maxHours: number;
    minNoticeHours: number;
  } | null;
  visitPoint?: VisitPoint | null;
  ratingAverage: number;
  ratingCount: number;
}

/** Who gives an experience. The rating is the guide's: an experience has none. */
export interface GuideRef {
  id: string;
  /** The names are `null` once the account is closed. */
  firstName: string | null;
  lastName: string | null;
  city: string | null;
  ratingAverage: number;
  ratingCount: number;
}

export interface ExperienceCard {
  id: string;
  title: string;
  category: ExperienceCategory;
  city: string | null;
  coverUrl: string | null;
  coverSizes: PhotoSizes | null;
  pricePerPerson: Money;
  currency: string;
  durationMinutes: number;
  maxParticipants: number;
  languages: string[];
  guide: GuideRef;
  publishedAt: string;
}

export interface PublicExperience extends ExperienceCard {
  description: string | null;
  meetingPoint: string | null;
  included: string[];
  notIncluded: string[];
  program: string | null;
  minNoticeHours: number;
  images: ImageView[];
  bookingsCount: number;
}

/** One value of a filter, with how many results it gives alone. */
export interface FilterChoice {
  value: string;
  count: number;
}

/** What a list can be filtered by now: `/api/public/{experiences,guides,artisans}/filters`. */
export interface FilterChoices {
  cities: FilterChoice[];
  languages?: FilterChoice[];
  categories?: FilterChoice[];
  crafts?: FilterChoice[];
  cooperatives?: { id: string; name: string; count: number }[];
}

export const LANDMARK_CATEGORIES = [
  'MOSQUE', 'MADRASA', 'PALACE', 'KASBAH', 'MEDINA', 'SOUK', 'SQUARE', 'GARDEN',
  'MUSEUM', 'MONUMENT', 'FORTIFICATION', 'ARCHAEOLOGICAL_SITE', 'RELIGIOUS_SITE', 'NATURAL_SITE', 'BEACH', 'OTHER',
] as const;
export type LandmarkCategory = (typeof LANDMARK_CATEGORIES)[number];

export interface Landmark {
  id: string;
  name: string;
  description: string | null;
  category: LandmarkCategory;
  zone: string | null;
  latitude: number;
  longitude: number;
  entryFee: Money;
  currency: string;
  priceCategory: string;
  unesco: boolean;
  historicalPeriod: string | null;
  architecturalNotes: string | null;
  intangibleHeritage: string | null;
}

export interface LandmarkPin {
  id: string;
  name: string;
  category: LandmarkCategory;
  zone: string | null;
  latitude: number;
  longitude: number;
  priceCategory: string;
  unesco: boolean;
}

export interface PublicReview {
  id: string;
  rating: number;
  comment: string | null;
  /** `null` once the author closed their account. */
  authorName: string | null;
  createdAt: string;
  updatedAt: string;
}
