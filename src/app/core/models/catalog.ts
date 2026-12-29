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

export interface ImageView {
  id: string;
  url: string;
  cover: boolean;
}

export interface ArtisanRef {
  id: string;
  firstName: string;
  lastName: string;
  city: string | null;
  cooperativeName: string | null;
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
  sale: PublicSale | null;
  workshop: PublicWorkshop | null;
  sustainabilityBadge: Badge | null;
  artisan: ArtisanRef;
  ratingAverage: number;
  ratingCount: number;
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

export interface SustainabilitySummary {
  totalProducts: number;
  summary: EcoSummary;
  badgeCounts: Partial<Record<Badge, number>>;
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
  craftCategory: string | null;
  bio: string | null;
  city: string | null;
  cooperative: { id: string; name: string; city: string | null } | null;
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

export interface GuideRef {
  id: string;
  firstName: string;
  lastName: string;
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
  pricePerPerson: Money;
  currency: string;
  durationMinutes: number;
  maxParticipants: number;
  languages: string[];
  guide: GuideRef;
  ratingAverage: number;
  ratingCount: number;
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

export type LandmarkCategory =
  | 'MOSQUE'
  | 'MADRASA'
  | 'PALACE'
  | 'KASBAH'
  | 'MEDINA'
  | 'SOUK'
  | 'SQUARE'
  | 'GARDEN'
  | 'MUSEUM'
  | 'MONUMENT'
  | 'FORTIFICATION'
  | 'ARCHAEOLOGICAL_SITE'
  | 'RELIGIOUS_SITE'
  | 'NATURAL_SITE'
  | 'BEACH'
  | 'OTHER';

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
  authorName: string;
  createdAt: string;
  updatedAt: string;
}
