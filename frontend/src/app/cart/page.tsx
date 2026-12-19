'use client';

import * as React from 'react';
import Link from 'next/link';
import { ExternalLink, ShoppingBag, Sparkles, Trash2 } from 'lucide-react';
import { PriceComparisonCard } from '@/components/cart/PriceComparisonCard';
import { Button } from '@/components/ui/button';
import { computeCartSummary } from '@/lib/pricing';
import { formatInr } from '@/lib/utils';
import { useEraFitStore } from '@/store/useEraFitStore';

export default function CartPage() {
  const { cart, outfitSummary, updateCartItem, removeCartItem, clearCart } = useEraFitStore();
  const summary = React.useMemo(
    () => outfitSummary || computeCartSummary(cart),
    [outfitSummary, cart]
  );

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-5 border-b border-white/[0.08] pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D8B979]">
            Indian E-Commerce Price Index
          </p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight text-[#F5F1E8] sm:text-5xl">
            Outfit Cart &amp; Cheapest INR Comparison
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#9A958C]">
            Select your size (S–XXL) per piece to surface in-stock offers across Amazon, Flipkart,
            Myntra, and Meesho with verified outbound links.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button asChild variant="outline" className="gap-1.5">
            <Link href="/try-on">
              <Sparkles className="h-4 w-4 text-[#D8B979]" />
              Fit Studio
            </Link>
          </Button>
          {cart.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              className="gap-1.5 text-[#9A958C] hover:text-rose-300"
              onClick={() => void clearCart()}
            >
              <Trash2 className="h-4 w-4" />
              Clear Cart
            </Button>
          )}
        </div>
      </div>

      {cart.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-white/[0.12] bg-[#111115] p-14 text-center">
          <ShoppingBag className="mb-3 h-9 w-9 text-[#D8B979]" />
          <h2 className="font-serif text-2xl font-semibold text-[#F5F1E8]">
            Your Outfit Cart is empty
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-[#9A958C]">
            Explore a generational era and click &ldquo;Acquire Entire Style&rdquo; or add
            individual garments to compare live INR prices.
          </p>
          <Button asChild className="mt-6">
            <Link href="/eras">Browse Era Catalog</Link>
          </Button>
        </div>
      ) : (
        <>
          {/* Total Outfit Best-Price Summary Banner */}
          <div className="grid divide-y divide-white/[0.08] rounded-md border border-[#D8B979]/25 bg-[#111115] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            <div className="space-y-2 p-6 lg:col-span-5">
              <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#D8B979]">
                Best-Price Outfit Total
              </p>
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-serif text-4xl font-semibold text-[#F5F1E8] sm:text-5xl">
                  {formatInr(summary.totalBestInr)}
                </span>
                <span className="text-sm text-[#9A958C] line-through">
                  {formatInr(summary.totalMrpInr)}
                </span>
              </div>
              {summary.totalSavingsInr > 0 && (
                <p className="text-xs font-medium text-emerald-300">
                  Save {formatInr(summary.totalSavingsInr)} vs higher-priced stores
                </p>
              )}
              <p className="text-xs leading-relaxed text-[#9A958C]">
                Combines lowest in-stock store across all {cart.length} item(s) in your active sizes
                ({formatInr(summary.savingsVsMrpInr)} savings vs combined MRP).
              </p>
              {summary.unavailableCount > 0 && (
                <p className="text-xs font-medium text-[#D8B979]">
                  Note: {summary.unavailableCount} piece(s) unavailable in your selected size — adjust
                  sizing below to include them.
                </p>
              )}
            </div>

            <div className="p-6 lg:col-span-7">
              <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.22em] text-[#9A958C]">
                Quick Checkout Links (Cheapest Store Per Piece)
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {summary.bestStoreLinks.map((link) => (
                  <a
                    key={link.clothingItemId}
                    href={link.affiliateUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow sponsored"
                    className="flex items-center justify-between gap-2 rounded-md border border-white/[0.08] bg-[#18181E] px-3.5 py-2.5 text-xs transition-colors hover:border-[#D8B979]/45"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#F5F1E8]">{link.itemName}</p>
                      <p className="text-[11px] text-[#9A958C]">
                        Size {link.selectedSize} &bull; {link.platform}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#D8B979]">
                      {formatInr(link.priceInr)}
                      <ExternalLink className="h-3 w-3" />
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-7 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-8 xl:col-span-9">
              {cart.map((entry) => (
                <PriceComparisonCard
                  key={entry.id}
                  cartItem={entry}
                  onSizeChange={(id, size) => void updateCartItem(id, { selectedSize: size })}
                  onRemove={(id) => void removeCartItem(id)}
                />
              ))}
            </div>

            {/* Sticky Breakdown Card */}
            <div className="lg:col-span-4 xl:col-span-3">
              <div className="sticky top-24 space-y-5 rounded-md border border-white/[0.08] bg-[#111115] p-6">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#D8B979]">
                    Summary
                  </p>
                  <h2 className="mt-0.5 font-serif text-2xl font-semibold text-[#F5F1E8]">
                    Price Breakdown
                  </h2>
                  <p className="mt-1 text-xs text-[#9A958C]">
                    Lowest in-stock totals updated for selected sizes.
                  </p>
                </div>

                <div className="space-y-2.5 border-t border-white/[0.08] pt-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#9A958C]">Pieces in Outfit</span>
                    <span className="font-semibold text-[#F5F1E8]">{cart.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9A958C]">Combined MRP</span>
                    <span className="text-[#9A958C] line-through">
                      {formatInr(summary.totalMrpInr)}
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span>Savings vs MRP</span>
                    <span className="font-semibold">-{formatInr(summary.savingsVsMrpInr)}</span>
                  </div>
                  <div className="flex justify-between text-[#D8B979]">
                    <span>Store Comparison Delta</span>
                    <span className="font-semibold">{formatInr(summary.totalSavingsInr)}</span>
                  </div>
                </div>

                <div className="border-t border-white/[0.08] pt-4">
                  <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#9A958C]">
                    Best Outfit Total
                  </p>
                  <p className="mt-1 font-serif text-4xl font-semibold text-[#F5F1E8]">
                    {formatInr(summary.totalBestInr)}
                  </p>
                </div>

                <p className="rounded-md border border-white/[0.08] bg-[#18181E] p-3 text-[11px] leading-relaxed text-[#9A958C]">
                  <strong className="font-medium text-[#F5F1E8]">Affiliate Note:</strong> Outbound
                  store links carry Amazon Associates / CueLinks attribution at no extra cost.
                </p>

                <Button asChild variant="outline" className="w-full">
                  <Link href="/eras">Add More Era Pieces</Link>
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
