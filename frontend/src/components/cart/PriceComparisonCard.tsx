'use client';

import { Clock, ExternalLink, IndianRupee, Sparkles, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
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
    <Card className="overflow-hidden">
      <CardHeader className="border-b bg-muted/25 p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div
              className="h-14 w-14 shrink-0 rounded-xl border border-black/10 shadow-sm"
              style={{
                background: `linear-gradient(135deg, ${item.colorHex} 0%, ${
                  item.secondaryColorHex || item.colorHex
                } 100%)`,
              }}
            />
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                {item.era && <Badge variant="secondary">{item.era.decadeLabel}</Badge>}
                <Badge variant="outline">{item.category}</Badge>
                <Badge variant="outline">{item.gender}</Badge>
              </div>
              <h3 className="mt-1.5 text-lg font-bold text-foreground">{item.name}</h3>
              <p className="text-xs text-muted-foreground">Fabric: {item.fabric}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Size Selector (S / M / L / XL / XXL) */}
            <div className="flex items-center gap-1 rounded-xl border bg-card p-1">
              <span className="px-2 text-xs font-semibold text-muted-foreground">Size</span>
              {SIZES.map((sz) => {
                const active = cartItem.selectedSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onSizeChange(cartItem.id, sz)}
                    className={cn(
                      'h-8 min-w-8 rounded-lg px-2 text-xs font-bold transition',
                      active
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="text-muted-foreground hover:text-destructive"
              title="Remove item from cart"
              onClick={() => onRemove(cartItem.id)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold uppercase tracking-wider text-muted-foreground">
              Store Comparison · Size {cartItem.selectedSize}
            </span>
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Clock className="h-3 w-3" />
              Checked {formatCheckedTimestamp(comparison.lastCheckedAt)}
            </span>
          </div>

          {cheapest ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
              <IndianRupee className="h-3.5 w-3.5" />
              Best Price: {formatInr(cheapest.priceInr)} on {cheapest.platform}
              {comparison.savingsInr > 0 && (
                <Badge variant="success" className="ml-1 px-2 text-[10px]">
                  Save {formatInr(comparison.savingsInr)}
                </Badge>
              )}
            </span>
          ) : (
            <span className="font-semibold text-destructive">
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
                  'flex flex-col justify-between rounded-xl border p-3.5 transition',
                  isCheapest
                    ? 'border-emerald-500 bg-emerald-50/75 ring-1 ring-emerald-500/40'
                    : eligible
                    ? 'bg-card'
                    : 'bg-muted/50 opacity-70'
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-bold text-foreground">{offer.platform}</span>
                    {isCheapest ? (
                      <Badge variant="success" className="gap-1 px-2 text-[10px]">
                        <Sparkles className="h-2.5 w-2.5" />
                        Best Price
                      </Badge>
                    ) : offer.unavailableReason ? (
                      <Badge
                        variant="outline"
                        className={cn(
                          'text-[10px]',
                          !offer.inStock ? 'text-destructive' : 'border-amber-300 text-amber-800'
                        )}
                      >
                        {offer.unavailableReason}
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[10px]">
                        In Stock
                      </Badge>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-baseline gap-2">
                    <span className="text-xl font-extrabold text-foreground">
                      {formatInr(offer.priceInr)}
                    </span>
                    <span className="text-xs text-muted-foreground line-through">
                      {formatInr(offer.mrpInr)}
                    </span>
                    {offer.discountPercent > 0 && (
                      <span className="text-[11px] font-semibold text-emerald-700">
                        {offer.discountPercent}% off
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Sizes: {offer.availableSizes.join(', ') || 'None'} • {offer.deliveryEstimate}
                  </p>
                </div>

                <div className="mt-3 pt-2">
                  {eligible ? (
                    <Button
                      asChild
                      size="sm"
                      variant={isCheapest ? 'default' : 'outline'}
                      className={cn(
                        'w-full gap-1.5',
                        isCheapest && 'bg-emerald-600 hover:bg-emerald-700'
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
      </CardContent>
    </Card>
  );
}
