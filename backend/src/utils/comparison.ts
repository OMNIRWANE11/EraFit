import {
  CartItemRecord,
  ClothingSize,
  EnrichedOffer,
  OutfitSummary,
  PlatformName,
  PriceComparisonResult,
  ProductOfferRecord,
} from '../types/models';
import { buildAffiliateUrl, extractBaseProductUrl, toPlatformKey } from './affiliate';

const PLATFORM_ORDER: PlatformName[] = ['Amazon', 'Flipkart', 'Myntra', 'Meesho'];

export function compareOffersForSize(
  clothingItemId: string,
  offers: ProductOfferRecord[],
  selectedSize: ClothingSize
): PriceComparisonResult {
  const byPlatform = new Map<PlatformName, ProductOfferRecord>();
  for (const offer of offers) {
    byPlatform.set(offer.platform, offer);
  }

  const ordered = PLATFORM_ORDER.map((p) => byPlatform.get(p)).filter(
    (o): o is ProductOfferRecord => Boolean(o)
  );

  const inStockRaw: ProductOfferRecord[] = [];
  const unavailableRaw: Array<{ offer: ProductOfferRecord; reason: string }> = [];

  for (const offer of ordered) {
    const hasSize = offer.availableSizes.includes(selectedSize);
    if (!offer.inStock) {
      unavailableRaw.push({ offer, reason: 'Out of Stock' });
    } else if (!hasSize) {
      unavailableRaw.push({ offer, reason: `Size ${selectedSize} Out of Stock` });
    } else {
      inStockRaw.push(offer);
    }
  }

  inStockRaw.sort((a, b) => a.priceInr - b.priceInr);
  unavailableRaw.sort((a, b) => a.offer.priceInr - b.offer.priceInr);

  const lowestPrice = inStockRaw[0]?.priceInr ?? null;
  const highestInStockPrice =
    inStockRaw.length > 0 ? inStockRaw[inStockRaw.length - 1].priceInr : null;

  const hydrate = (
    offer: ProductOfferRecord,
    isCheapest: boolean,
    isEligible: boolean,
    unavailableReason: string | null
  ): EnrichedOffer => {
    const baseUrl = offer.productUrl || extractBaseProductUrl(offer.affiliateUrl);
    let trackedUrl = offer.affiliateUrl;
    try {
      trackedUrl = buildAffiliateUrl(offer.platform, baseUrl);
    } catch {
      // Keep original URL if seed/custom URL couldn't be parsed
    }

    return {
      ...offer,
      productUrl: baseUrl,
      affiliateUrl: trackedUrl,
      platformKey: toPlatformKey(offer.platform),
      isCheapest,
      isSizeAvailable: offer.availableSizes.includes(selectedSize),
      isEligible,
      unavailableReason,
      discountPercent: Math.max(
        0,
        Math.round(((offer.mrpInr - offer.priceInr) / Math.max(1, offer.mrpInr)) * 100)
      ),
    };
  };

  const inStockOffers = inStockRaw.map((offer, idx) =>
    hydrate(offer, idx === 0, true, null)
  );
  const unavailableOffers = unavailableRaw.map(({ offer, reason }) =>
    hydrate(offer, false, false, reason)
  );

  const cheapestOffer = inStockOffers[0] || null;
  const savingsInr =
    cheapestOffer && highestInStockPrice !== null
      ? Math.max(0, highestInStockPrice - cheapestOffer.priceInr)
      : 0;
  const savingsVsMrpInr = cheapestOffer
    ? Math.max(0, cheapestOffer.mrpInr - cheapestOffer.priceInr)
    : 0;

  const timestamps = ordered
    .map((o) => o.lastCheckedAt)
    .filter((t): t is string => Boolean(t))
    .sort();
  const lastCheckedAt = timestamps.length > 0 ? timestamps[timestamps.length - 1] : null;

  return {
    clothingItemId,
    selectedSize,
    inStockOffers,
    unavailableOffers,
    cheapestOffer,
    savingsInr,
    savingsVsMrpInr,
    lastCheckedAt,
  };
}

export function computeOutfitSummary(cartItems: CartItemRecord[]): OutfitSummary {
  let totalBestInr = 0;
  let totalMrpInr = 0;
  let totalSavingsInr = 0;
  let unavailableCount = 0;
  const bestStoreLinks: OutfitSummary['bestStoreLinks'] = [];

  for (const cartItem of cartItems) {
    const comparison =
      cartItem.priceComparison ||
      compareOffersForSize(
        cartItem.clothingItemId,
        cartItem.clothingItem?.offers || [],
        cartItem.selectedSize
      );

    if (!comparison.cheapestOffer) {
      unavailableCount += 1;
      continue;
    }

    const qty = cartItem.quantity || 1;
    totalBestInr += comparison.cheapestOffer.priceInr * qty;
    totalMrpInr += comparison.cheapestOffer.mrpInr * qty;
    totalSavingsInr += comparison.savingsInr * qty;

    bestStoreLinks.push({
      clothingItemId: cartItem.clothingItemId,
      itemName: cartItem.clothingItem?.name || 'EraFit Item',
      selectedSize: cartItem.selectedSize,
      platform: comparison.cheapestOffer.platform,
      priceInr: comparison.cheapestOffer.priceInr,
      affiliateUrl: comparison.cheapestOffer.affiliateUrl,
    });
  }

  return {
    totalBestInr,
    totalMrpInr,
    totalSavingsInr,
    savingsVsMrpInr: Math.max(0, totalMrpInr - totalBestInr),
    unavailableCount,
    bestStoreLinks,
  };
}
