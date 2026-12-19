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
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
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
      <Card className="flex h-full flex-col overflow-hidden transition hover:border-primary/40 hover:shadow-md">
        <div
          className="relative flex h-28 items-end justify-between p-4"
          style={{
            background: `linear-gradient(135deg, ${item.colorHex} 0%, ${
              item.secondaryColorHex || item.colorHex
            } 100%)`,
          }}
        >
          <div className="flex gap-1.5">
            <Badge className="bg-black/65 text-white backdrop-blur-sm">{item.category}</Badge>
            <Badge variant="secondary" className="bg-white/90 text-foreground">
              {item.gender}
            </Badge>
          </div>
          {bestOffer && (
            <div className="rounded-lg bg-white/95 px-2.5 py-1 text-right shadow-sm">
              <p className="text-[10px] font-medium uppercase text-muted-foreground">
                From ({bestOffer.platform})
              </p>
              <p className="text-sm font-bold text-foreground">{formatInr(bestOffer.priceInr)}</p>
            </div>
          )}
        </div>

        <CardHeader className="pb-2">
          <h3 className="text-base font-bold leading-snug text-foreground">{item.name}</h3>
          <p className="text-xs font-medium text-muted-foreground">Fabric: {item.fabric}</p>
        </CardHeader>

        <CardContent className="flex-1 space-y-3">
          <p className="text-xs leading-relaxed text-muted-foreground">{item.description}</p>
          <div className="flex flex-wrap gap-1">
            {item.occasions.slice(0, 3).map((occ) => (
              <span
                key={occ}
                className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
              >
                {occ}
              </span>
            ))}
          </div>
        </CardContent>

        <CardFooter className="gap-1.5 border-t bg-muted/20 p-3">
          <Button
            type="button"
            size="sm"
            variant={inCart ? 'secondary' : 'default'}
            className="flex-1 gap-1.5"
            onClick={() => onAdd(item.id)}
          >
            {inCart ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                In Cart
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                Add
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
            <IndianRupee className="h-3.5 w-3.5 text-emerald-700" />
            Compare
          </Button>
          <Button asChild size="sm" variant="outline" className="gap-1 px-2.5">
            <Link href="/try-on" title="Preview in AI Model Studio">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
            </Link>
          </Button>
          {inCart && (
            <Button asChild size="sm" variant="outline" className="px-2.5" title="View in Cart">
              <Link href="/cart">
                <ShoppingBag className="h-3.5 w-3.5" />
              </Link>
            </Button>
          )}
        </CardFooter>
      </Card>

      {/* Store Price Comparison Modal */}
      <Dialog open={compareOpen} onOpenChange={setCompareOpen}>
        <DialogHeader>
          <DialogTitle className="text-lg">{item.name}</DialogTitle>
          <DialogDescription>
            Compare real-time INR stock &amp; prices across Amazon, Flipkart, Myntra, and Meesho.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-xl border bg-muted/30 p-1">
              <span className="px-2 text-xs font-semibold text-muted-foreground">Size</span>
              {SIZES.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={cn(
                    'h-7 min-w-7 rounded-lg px-2 text-xs font-bold transition',
                    selectedSize === sz
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-card'
                  )}
                >
                  {sz}
                </button>
              ))}
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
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
                  'flex items-center justify-between gap-3 rounded-xl border p-3',
                  offer.isCheapest
                    ? 'border-emerald-500 bg-emerald-50/75'
                    : offer.isEligible
                    ? 'bg-card'
                    : 'bg-muted/50 opacity-70'
                )}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold">{offer.platform}</span>
                    {offer.isCheapest ? (
                      <Badge variant="success" className="gap-1 px-2 text-[10px]">
                        <Sparkles className="h-2.5 w-2.5" />
                        Best Price
                      </Badge>
                    ) : offer.unavailableReason ? (
                      <Badge variant="outline" className="text-[10px] text-amber-800">
                        {offer.unavailableReason}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    <span className="font-bold text-foreground">{formatInr(offer.priceInr)}</span>{' '}
                    <span className="line-through">{formatInr(offer.mrpInr)}</span> •{' '}
                    {offer.deliveryEstimate}
                  </p>
                </div>

                {offer.isEligible ? (
                  <Button
                    asChild
                    size="sm"
                    variant={offer.isCheapest ? 'default' : 'outline'}
                    className={cn(
                      'shrink-0 gap-1',
                      offer.isCheapest && 'bg-emerald-600 hover:bg-emerald-700'
                    )}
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
            <p className="rounded-xl bg-emerald-50 p-2.5 text-center text-xs font-semibold text-emerald-800">
              Best Price on {activeComparison.cheapestOffer.platform} saves{' '}
              {formatInr(activeComparison.savingsInr)} compared to other in-stock stores!
            </p>
          )}
        </div>
      </Dialog>
    </>
  );
}
