import { CartItem, ClothingSize, PlatformName, ProductOffer } from '@/types/erafit';

export function findCheapestInStockOffer(
  offers: ProductOffer[],
  selectedSize: ClothingSize
): ProductOffer | null {
  const eligible = offers.filter(
    (offer) => offer.inStock && offer.availableSizes.includes(selectedSize)
  );
  if (eligible.length === 0) return null;
  return eligible.reduce((best, curr) => (curr.priceInr < best.priceInr ? curr : best), eligible[0]);
}

export function getLowestStartingOffer(offers: ProductOffer[]): ProductOffer | null {
  const inStock = offers.filter((o) => o.inStock);
  const pool = inStock.length > 0 ? inStock : offers;
  if (pool.length === 0) return null;
  return pool.reduce((best, curr) => (curr.priceInr < best.priceInr ? curr : best), pool[0]);
}

export function computeCartSummary(cartItems: CartItem[]) {
  let totalBestInr = 0;
  let totalMrpInr = 0;
  let totalHighestInStockInr = 0;
  let unavailableCount = 0;

  for (const cartItem of cartItems) {
    const offers = cartItem.clothingItem?.offers || [];
    const cheapest = findCheapestInStockOffer(offers, cartItem.selectedSize);
    const eligible = offers.filter(
      (o) => o.inStock && o.availableSizes.includes(cartItem.selectedSize)
    );

    if (!cheapest) {
      unavailableCount += 1;
      continue;
    }

    const qty = cartItem.quantity || 1;
    totalBestInr += cheapest.priceInr * qty;
    totalMrpInr += cheapest.mrpInr * qty;
    const highest = eligible.reduce((max, o) => (o.priceInr > max ? o.priceInr : max), cheapest.priceInr);
    totalHighestInStockInr += highest * qty;
  }

  return {
    totalBestInr,
    totalMrpInr,
    savingsVsMrp: Math.max(0, totalMrpInr - totalBestInr),
    savingsVsHighestPlatform: Math.max(0, totalHighestInStockInr - totalBestInr),
    unavailableCount,
  };
}

export const PLATFORM_ORDER: PlatformName[] = ['Amazon', 'Flipkart', 'Myntra', 'Meesho'];
