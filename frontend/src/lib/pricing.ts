import {
  CartItem,
  ClothingSize,
  EnrichedOffer,
  OutfitSummary,
  PlatformKey,
  PlatformName,
  PriceComparisonResult,
  ProductOffer,
} from '@/types/erafit';

export const PLATFORM_ORDER: PlatformName[] = ['Amazon', 'Flipkart', 'Myntra', 'Meesho'];

export function buildLocalComparison(
  clothingItemId: string,
  offers: ProductOffer[],
  selectedSize: ClothingSize
): PriceComparisonResult {
  const byPlatform = new Map<PlatformName, ProductOffer>();
  for (const o of offers) byPlatform.set(o.platform, o);
  const ordered = PLATFORM_ORDER.map((p) => byPlatform.get(p)).filter(
    (o): o is ProductOffer => Boolean(o)
  );

  const inStockRaw: ProductOffer[] = [];
  const unavailableRaw: Array<{ offer: ProductOffer; reason: string }> = [];

  for (const offer of ordered) {
    if (!offer.inStock) {
      unavailableRaw.push({ offer, reason: 'Out of Stock' });
    } else if (!offer.availableSizes.includes(selectedSize)) {
      unavailableRaw.push({ offer, reason: `Size ${selectedSize} Out of Stock` });
    } else {
      inStockRaw.push(offer);
    }
  }

  inStockRaw.sort((a, b) => a.priceInr - b.priceInr);
  unavailableRaw.sort((a, b) => a.offer.priceInr - b.offer.priceInr);

  const highestInStock =
    inStockRaw.length > 0 ? inStockRaw[inStockRaw.length - 1].priceInr : null;

  const mapToEnriched = (
    offer: ProductOffer,
    isCheapest: boolean,
    isEligible: boolean,
    unavailableReason: string | null
  ): EnrichedOffer => ({
    ...offer,
    platformKey: offer.platform.toUpperCase() as PlatformKey,
    isCheapest,
    isSizeAvailable: offer.availableSizes.includes(selectedSize),
    isEligible,
    unavailableReason,
    discountPercent: Math.max(
      0,
      Math.round(((offer.mrpInr - offer.priceInr) / Math.max(1, offer.mrpInr)) * 100)
    ),
  });

  const inStockOffers = inStockRaw.map((o, idx) => mapToEnriched(o, idx === 0, true, null));
  const unavailableOffers = unavailableRaw.map(({ offer, reason }) =>
    mapToEnriched(offer, false, false, reason)
  );

  const cheapestOffer = inStockOffers[0] || null;
  const savingsInr =
    cheapestOffer && highestInStock !== null
      ? Math.max(0, highestInStock - cheapestOffer.priceInr)
      : 0;
  const savingsVsMrpInr = cheapestOffer
    ? Math.max(0, cheapestOffer.mrpInr - cheapestOffer.priceInr)
    : 0;

  const timestamps = ordered
    .map((o) => o.lastCheckedAt)
    .filter((t): t is string => Boolean(t))
    .sort();

  return {
    clothingItemId,
    selectedSize,
    inStockOffers,
    unavailableOffers,
    cheapestOffer,
    savingsInr,
    savingsVsMrpInr,
    lastCheckedAt: timestamps.length > 0 ? timestamps[timestamps.length - 1] : null,
  };
}

export function getLowestStartingOffer(offers: ProductOffer[]): ProductOffer | null {
  const inStock = offers.filter((o) => o.inStock);
  const pool = inStock.length > 0 ? inStock : offers;
  if (pool.length === 0) return null;
  return pool.reduce((best, curr) => (curr.priceInr < best.priceInr ? curr : best), pool[0]);
}

export function computeCartSummary(cartItems: CartItem[]): OutfitSummary {
  let totalBestInr = 0;
  let totalMrpInr = 0;
  let totalSavingsInr = 0;
  let unavailableCount = 0;
  const bestStoreLinks: OutfitSummary['bestStoreLinks'] = [];

  for (const cartItem of cartItems) {
    const comparison =
      cartItem.priceComparison ||
      buildLocalComparison(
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
