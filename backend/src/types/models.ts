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

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  gender: Gender | null;
  avatarUrl: string | null;
  authProvider: string;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MannequinProfileRecord {
  id: string;
  userId: string;
  profileName: string;
  heightCm: number;
  chestCm: number;
  waistCm: number;
  hipsCm: number;
  shouldersCm: number;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EraRecord {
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
}

export interface ProductOfferRecord {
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

export interface EnrichedOffer extends ProductOfferRecord {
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

export interface ClothingItemRecord {
  id: string;
  eraId: string;
  eraSlug?: string;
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
  offers: ProductOfferRecord[];
}

export interface CartItemRecord {
  id: string;
  userId: string;
  clothingItemId: string;
  selectedSize: ClothingSize;
  isEquippedOnMannequin: boolean;
  quantity: number;
  createdAt: string;
  updatedAt: string;
  clothingItem?: ClothingItemRecord & { era?: EraRecord };
  priceComparison?: PriceComparisonResult;
}
