'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Check,
  Clock,
  ExternalLink,
  IndianRupee,
  Plus,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { api } from '@/lib/api';
import { buildLocalComparison, getLowestStartingOffer } from '@/lib/pricing';
import { cn, formatCheckedTimestamp, formatInr, SIZES } from '@/lib/utils';
import { ClothingItem, ClothingSize, PriceComparisonResult } from '@/types/erafit';

interface ClothingCardProps {
  item: ClothingItem;
  inCart: boolean;
  onAdd: (itemId: string) => void;
}

export function ClothingCard({ item, inCart, onAdd }: ClothingCardProps) {
  const bestOffer = getLowestStartingOffer(item.offers);
  const [compareOpen, setCompareOpen] = React.useState(false);
  const [selectedSize, setSelectedSize] = React.useState<ClothingSize>('M');
  const [comparison, setComparison] = React.useState<PriceComparisonResult | null>(null);
  const [loadingCompare, setLoadingCompare] = React.useState(false);

  React.useEffect(() => {
    if (!compareOpen) return;
    let active = true;
    setLoadingCompare(true);
    api
      .compareOffers(item.id, selectedSize)
      .then((res) => {
        if (active) setComparison(res);
      })
      .catch(() => {
        if (active) setComparison(buildLocalComparison(item.id, item.offers, selectedSize));
      })
      .finally(() => {
        if (active) setLoadingCompare(false);
      });
    return () => {
      active = false;
    };
  }, [compareOpen, selectedSize, item.id, item.offers]);

  const activeComparison =
    comparison && comparison.selectedSize === selectedSize
      ? comparison
      : buildLocalComparison(item.id, item.offers, selectedSize);

  const orderedOffers = [
    ...activeComparison.inStockOffers,
    ...activeComparison.unavailableOffers,
  ];

  return (
    <>
      <div className="group flex h-full flex-col overflow-hidden rounded-md border border-white/[0.08] bg-[#18181E] transition-colors hover:border-[#D8B979]/35">
        {/* Textile Swatch Plate */}
        <div
          className="relative flex h-32 items-end justify-between border-b border-white/[0.08] p-4"
          style={{
            background: `linear-gradient(135deg, ${item.colorHex} 0%, ${
              item.secondaryColorHex || item.colorHex
            } 100%)`,
          }}
        >
          <div className="flex items-center gap-1.5">
            <span className="rounded-sm border border-white/15 bg-[#09090B]/80 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#F5F1E8] backdrop-blur-md">
              {item.category}
            </span>
            <span className="rounded-sm border border-white/15 bg-[#09090B]/65 px-2 py-0.5 text-[10px] font-medium text-[#F5F1E8] backdrop-blur-md">
              {item.gender}
            </span>
          </div>

          {bestOffer && (
            <div className="rounded-sm border border-[#D8B979]/30 bg-[#09090B]/85 px-2.5 py-1 text-right backdrop-blur-md">
              <p className="text-[9px] font-medium uppercase tracking-wider text-[#9A958C]">
                From &bull; {bestOffer.platform}
              </p>
              <p className="font-serif text-base font-semibold leading-tight text-[#D8B979]">
                {formatInr(bestOffer.priceInr)}
              </p>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col justify-between p-5">
          <div className="space-y-3">
            <div>
              <h3 className="font-serif text-xl font-semibold leading-snug text-[#F5F1E8]">
                {item.name}
              </h3>
              <p className="mt-0.5 text-xs font-medium text-[#D8B979]">{item.fabric}</p>
            </div>

            <p className="text-xs leading-relaxed text-[#9A958C]">{item.description}</p>

            <div className="flex flex-wrap gap-1.5">
              {item.occasions.slice(0, 3).map((occ) => (
                <span
                  key={occ}
                  className="rounded-sm border border-white/[0.08] bg-[#111115] px-2 py-0.5 text-[10px] font-medium text-[#9A958C]"
                >
                  {occ}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-5 flex items-center gap-1.5 border-t border-white/[0.08] pt-4">
            <Button
              type="button"
              size="sm"
              variant={inCart ? 'secondary' : 'default'}
              className="flex-1 gap-1.5"
              onClick={() => onAdd(item.id)}
            >
              {inCart ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#D8B979]" />
                  In Cart
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  Add Piece
                </>
              )}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1"
              onClick={() => setCompareOpen(true)}
              title="Compare Indian store prices"
            >
              <IndianRupee className="h-3.5 w-3.5 text-[#D8B979]" />
              Compare
            </Button>
            <Button asChild size="sm" variant="outline" className="px-2.5">
              <Link href="/try-on" title="Preview in Fit Studio">
                <Sparkles className="h-3.5 w-3.5 text-[#D8B979]" />
              </Link>
            </Button>
            {inCart && (
              <Button asChild size="sm" variant="outline" className="px-2.5" title="View in Cart">
                <Link href="/cart">
                  <ShoppingBag className="h-3.5 w-3.5" />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Store Price Comparison Modal */}
      <Dialog open={compareOpen} onOpenChange={setCompareOpen}>
        <DialogHeader>
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D8B979]">
            INR Price Index
          </p>
          <DialogTitle>{item.name}</DialogTitle>
          <DialogDescription>
            Compare verified INR stock &amp; prices across Amazon, Flipkart, Myntra, and Meesho.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#18181E] p-0.5">
              <span className="px-2 text-[11px] font-medium uppercase tracking-wider text-[#9A958C]">
                Size
              </span>
              {SIZES.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={cn(
                    'h-7 min-w-7 rounded-[4px] px-2 text-xs font-medium transition-colors',
                    selectedSize === sz
                      ? 'bg-[#D8B979] font-semibold text-[#0A0A0C]'
                      : 'text-[#9A958C] hover:text-[#F5F1E8]'
                  )}
                >
                  {sz}
                </button>
              ))}
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#9A958C]">
              <Clock className="h-3 w-3" />
              {loadingCompare
                ? 'Checking...'
                : `Checked ${formatCheckedTimestamp(activeComparison.lastCheckedAt)}`}
            </span>
          </div>

          <div className="space-y-2">
            {orderedOffers.map((offer) => (
              <div
                key={offer.id}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-md border p-3.5',
                  offer.isCheapest
                    ? 'border-[#D8B979]/55 bg-[#1B1913]'
                    : offer.isEligible
                    ? 'border-white/[0.08] bg-[#18181E]'
                    : 'border-white/[0.06] bg-[#141418] opacity-55'
                )}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#F5F1E8]">
                      {offer.platform}
                    </span>
                    {offer.isCheapest ? (
                      <Badge variant="default" className="px-2 text-[10px]">
                        Best Price
                      </Badge>
                    ) : offer.unavailableReason ? (
                      <Badge variant="warning" className="text-[10px]">
                        {offer.unavailableReason}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs text-[#9A958C]">
                    <span className="font-semibold text-[#F5F1E8]">{formatInr(offer.priceInr)}</span>{' '}
                    <span className="line-through">{formatInr(offer.mrpInr)}</span> &bull;{' '}
                    {offer.deliveryEstimate}
                  </p>
                </div>

                {offer.isEligible ? (
                  <Button
                    asChild
                    size="sm"
                    variant={offer.isCheapest ? 'default' : 'outline'}
                    className="shrink-0 gap-1"
                  >
                    <a
                      href={offer.affiliateUrl}
                      target="_blank"
                      rel="noopener noreferrer nofollow sponsored"
                    >
                      Buy
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </Button>
                ) : (
                  <Button type="button" size="sm" variant="outline" disabled className="shrink-0">
                    Unavailable
                  </Button>
                )}
              </div>
            ))}
          </div>

          {activeComparison.savingsInr > 0 && activeComparison.cheapestOffer && (
            <p className="rounded-md border border-[#D8B979]/30 bg-[#1B1913] p-3 text-center text-xs font-medium text-[#D8B979]">
              Best Price on {activeComparison.cheapestOffer.platform} saves{' '}
              {formatInr(activeComparison.savingsInr)} compared to other in-stock retailers.
            </p>
          )}
        </div>
      </Dialog>
    </>
  );
}
