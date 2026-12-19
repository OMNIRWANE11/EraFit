'use client';

import { Clock, ExternalLink, IndianRupee, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { buildLocalComparison } from '@/lib/pricing';
import { cn, formatCheckedTimestamp, formatInr, SIZES } from '@/lib/utils';
import { CartItem, ClothingSize } from '@/types/erafit';

interface PriceComparisonCardProps {
  cartItem: CartItem;
  onSizeChange: (cartItemId: string, size: ClothingSize) => void;
  onRemove: (cartItemId: string) => void;
}

export function PriceComparisonCard({
  cartItem,
  onSizeChange,
  onRemove,
}: PriceComparisonCardProps) {
  const item = cartItem.clothingItem;
  if (!item) return null;

  const comparison =
    cartItem.priceComparison && cartItem.priceComparison.selectedSize === cartItem.selectedSize
      ? cartItem.priceComparison
      : buildLocalComparison(item.id, item.offers, cartItem.selectedSize);

  const orderedOffers = [...comparison.inStockOffers, ...comparison.unavailableOffers];
  const cheapest = comparison.cheapestOffer;

  return (
    <div className="overflow-hidden rounded-md border border-[#E4DFD7] bg-[#FFFFFF]">
      <div className="border-b border-[#E4DFD7] bg-[#FCFBF8] p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div
              className="h-14 w-14 shrink-0 rounded-sm border border-black/10"
              style={{
                background: `linear-gradient(135deg, ${item.colorHex} 0%, ${
                  item.secondaryColorHex || item.colorHex
                } 100%)`,
              }}
            />
            <div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-[#6B655E]">
                {item.era && <span className="text-[#B85D3B]">{item.era.decadeLabel}</span>}
                {item.era && <span>&bull;</span>}
                <span>{item.category}</span>
                <span>&bull;</span>
                <span>{item.gender}</span>
              </div>
              <h3 className="mt-1 font-serif text-xl font-semibold text-[#121212]">
                {item.name}
              </h3>
              <p className="text-xs text-[#6B655E]">Fabric: {item.fabric}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Segmented Size Selector */}
            <div className="flex items-center gap-0.5 rounded-md border border-[#E4DFD7] bg-[#F6F4EF] p-0.5">
              <span className="px-2 text-[11px] font-medium uppercase tracking-wider text-[#6B655E]">
                Size
              </span>
              {SIZES.map((sz) => {
                const active = cartItem.selectedSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onSizeChange(cartItem.id, sz)}
                    className={cn(
                      'h-8 min-w-8 rounded-[4px] px-2 text-xs font-medium transition-colors',
                      active
                        ? 'bg-[#121212] text-[#F8F6F2]'
                        : 'text-[#6B655E] hover:text-[#121212]'
                    )}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onRemove(cartItem.id)}
              title="Remove item from cart"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-[#6B655E] transition-colors hover:border-[#E4DFD7] hover:text-[#8F2D2D]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#6B655E]">
              Retailer Comparison &bull; Size {cartItem.selectedSize}
            </span>
            <span className="inline-flex items-center gap-1 text-[#6B655E]">
              <Clock className="h-3 w-3" />
              Checked {formatCheckedTimestamp(comparison.lastCheckedAt)}
            </span>
          </div>

          {cheapest ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#265A3D]">
              <IndianRupee className="h-3.5 w-3.5" />
              Best Price: {formatInr(cheapest.priceInr)} on {cheapest.platform}
              {comparison.savingsInr > 0 && (
                <Badge variant="success" className="ml-1 px-2 text-[10px]">
                  Save {formatInr(comparison.savingsInr)}
                </Badge>
              )}
            </span>
          ) : (
            <span className="font-medium text-[#8F2D2D]">
              Size {cartItem.selectedSize} out of stock across all 4 stores — try another size
            </span>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {orderedOffers.map((offer) => {
            const isCheapest = offer.isCheapest;
            const eligible = offer.isEligible;

            return (
              <div
                key={offer.id}
                className={cn(
                  'flex flex-col justify-between rounded-md border p-3.5 transition-colors',
                  isCheapest
                    ? 'border-[#265A3D] bg-[#EEF5F0]/75'
                    : eligible
                    ? 'border-[#E4DFD7] bg-[#FCFBF8]'
                    : 'border-[#E4DFD7] bg-[#F6F4EF]/60 opacity-65'
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-semibold text-[#121212]">{offer.platform}</span>
                    {isCheapest ? (
                      <Badge variant="success" className="px-2 text-[10px]">
                        Best Price
                      </Badge>
                    ) : offer.unavailableReason ? (
                      <Badge variant="warning" className="text-[10px]">
                        {offer.unavailableReason}
                      </Badge>
                    ) : (
                      <span className="text-[10px] font-medium text-[#6B655E]">In Stock</span>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-baseline gap-2">
                    <span className="font-serif text-2xl font-semibold text-[#121212]">
                      {formatInr(offer.priceInr)}
                    </span>
                    <span className="text-xs text-[#6B655E] line-through">
                      {formatInr(offer.mrpInr)}
                    </span>
                    {offer.discountPercent > 0 && (
                      <span className="text-[11px] font-medium text-[#265A3D]">
                        {offer.discountPercent}% off
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-[11px] text-[#6B655E]">
                    Sizes: {offer.availableSizes.join(', ') || 'None'} &bull;{' '}
                    {offer.deliveryEstimate}
                  </p>
                </div>

                <div className="mt-3.5 pt-1">
                  {eligible ? (
                    <Button
                      asChild
                      size="sm"
                      variant={isCheapest ? 'default' : 'outline'}
                      className={cn(
                        'w-full gap-1.5',
                        isCheapest && 'bg-[#265A3D] hover:bg-[#1E4A31]'
                      )}
                    >
                      <a
                        href={offer.affiliateUrl}
                        target="_blank"
                        rel="noopener noreferrer nofollow sponsored"
                      >
                        Buy on {offer.platform}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                  ) : (
                    <Button type="button" size="sm" variant="outline" disabled className="w-full">
                      {offer.unavailableReason || `Unavailable (${cartItem.selectedSize})`}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
