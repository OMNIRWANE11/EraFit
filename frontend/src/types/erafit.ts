export type Gender = 'Male' | 'Female' | 'Other';
export type ItemGender = 'Male' | 'Female' | 'Unisex';
export type ClothingCategory = 'Hat' | 'Top' | 'Outerwear' | 'Bottom' | 'Socks' | 'Shoes';
export type ClothingSize = 'S' | 'M' | 'L' | 'XL' | 'XXL';
export type PlatformName = 'Amazon' | 'Flipkart' | 'Myntra' | 'Meesho';
export type PlatformKey = 'AMAZON' | 'FLIPKART' | 'MYNTRA' | 'MEESHO';

export type OccasionTag =
  | 'College'
  | 'Company Interview'
  | 'Dinner Date'
  | 'Movies'
  | 'Family Function'
  | "Indian & Int'l Festivals";

export interface User {
  id: string;
  email: string;
  name: string;
  gender: Gender | null;
  avatarUrl: string | null;
  authProvider: string;
  onboardingCompleted?: boolean;
}

export interface MannequinMeasurements {
  heightCm: number;
  chestCm: number;
  waistCm: number;
  hipsCm: number;
  shouldersCm: number;
}

export interface MannequinProfile extends MannequinMeasurements {
  id: string;
  userId: string;
  profileName: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Era {
  id: string;
  slug: string;
  name: string;
  decadeLabel: string;
  tagline: string;
  historySummary: string;
  culturalNotes: string;
  keySilhouettes: string[];
  colorPalette: string[];
  sortOrder: number;
  itemCount?: number;
}

export interface ProductOffer {
  id: string;
  clothingItemId: string;
  platform: PlatformName;
  priceInr: number;
  mrpInr: number;
  availableSizes: ClothingSize[];
  productUrl?: string | null;
  affiliateUrl: string;
  inStock: boolean;
  deliveryEstimate: string;
  lastCheckedAt?: string;
  updatedAt?: string;
}

export interface EnrichedOffer extends ProductOffer {
  platformKey: PlatformKey;
  isCheapest: boolean;
  isSizeAvailable: boolean;
  isEligible: boolean;
  unavailableReason: string | null;
  discountPercent: number;
}

export interface PriceComparisonResult {
  clothingItemId: string;
  selectedSize: ClothingSize;
  inStockOffers: EnrichedOffer[];
  unavailableOffers: EnrichedOffer[];
  cheapestOffer: EnrichedOffer | null;
  savingsInr: number;
  savingsVsMrpInr: number;
  lastCheckedAt: string | null;
}

export interface OutfitSummary {
  totalBestInr: number;
  totalMrpInr: number;
  totalSavingsInr: number;
  savingsVsMrpInr: number;
  unavailableCount: number;
  bestStoreLinks: Array<{
    clothingItemId: string;
    itemName: string;
    selectedSize: ClothingSize;
    platform: PlatformName;
    priceInr: number;
    affiliateUrl: string;
  }>;
}

export interface PriceSyncReport {
  syncedOffersCount: number;
  validUrlsCount: number;
  invalidUrlsCount: number;
  itemsEvaluated: number;
  syncedAt: string;
}

export interface ClothingItem {
  id: string;
  eraId: string;
  eraSlug?: string;
  era?: Era;
  name: string;
  category: ClothingCategory;
  gender: ItemGender;
  occasions: OccasionTag[];
  description: string;
  fabric: string;
  colorHex: string;
  secondaryColorHex: string | null;
  styleVariant: string;
  imageUrl: string | null;
  offers: ProductOffer[];
}

export interface CartItem {
  id: string;
  userId: string;
  clothingItemId: string;
  selectedSize: ClothingSize;
  isEquippedOnMannequin: boolean;
  quantity: number;
  createdAt: string;
  updatedAt: string;
  clothingItem?: ClothingItem;
  priceComparison?: PriceComparisonResult;
}
