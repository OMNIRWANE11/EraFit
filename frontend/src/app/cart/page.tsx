'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ExternalLink,
  IndianRupee,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PriceComparisonCard } from '@/components/cart/PriceComparisonCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge variant="secondary" className="mb-2 gap-1">
            <IndianRupee className="h-3 w-3 text-primary" />
            Indian E-Commerce Price Engine
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Outfit Cart &amp; Cheapest INR Comparison
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Select your size (S–XXL) per piece to filter in-stock offers across Amazon, Flipkart,
            Myntra, and Meesho with monetized store links.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="gap-1.5">
            <Link href="/try-on">
              <Sparkles className="h-4 w-4 text-primary" />
              AI Model Studio
            </Link>
          </Button>
          {cart.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              className="gap-1.5 text-muted-foreground hover:text-destructive"
              onClick={() => void clearCart()}
            >
              <Trash2 className="h-4 w-4" />
              Clear Cart
            </Button>
          )}
        </div>
      </div>

      {cart.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <ShoppingBag className="mb-3 h-10 w-10 text-muted-foreground" />
            <h2 className="text-xl font-bold">Your Outfit Cart is empty</h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Explore a generational era and click &ldquo;Acquire Entire Style&rdquo; or add
              individual clothing items to compare INR prices.
            </p>
            <Button asChild className="mt-5">
              <Link href="/eras">Browse Era Catalog</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Top Total Outfit Best-Price Summary Banner */}
          <Card className="border-emerald-500/35 bg-gradient-to-r from-emerald-50/60 via-card to-amber-50/40">
            <CardContent className="grid gap-5 p-5 lg:grid-cols-12 lg:items-center">
              <div className="space-y-1.5 lg:col-span-5">
                <Badge variant="success" className="gap-1">
                  <Sparkles className="h-3 w-3" />
                  Total Outfit Best-Price Summary
                </Badge>
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-3xl font-extrabold text-foreground">
                    {formatInr(summary.totalBestInr)}
                  </span>
                  <span className="text-sm text-muted-foreground line-through">
                    {formatInr(summary.totalMrpInr)}
                  </span>
                  {summary.totalSavingsInr > 0 && (
                    <span className="text-sm font-semibold text-emerald-700">
                      Save {formatInr(summary.totalSavingsInr)} vs pricier stores
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Combines the cheapest in-stock store for all {cart.length} item(s) in your chosen
                  sizes ({formatInr(summary.savingsVsMrpInr)} total savings vs MRP).
                </p>
                {summary.unavailableCount > 0 && (
                  <p className="text-xs font-semibold text-amber-800">
                    Note: {summary.unavailableCount} item(s) currently unavailable in your chosen
                    size — switch sizes below to include them.
                  </p>
                )}
              </div>

              <div className="lg:col-span-7">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Quick Checkout Links (Cheapest Store Per Item)
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {summary.bestStoreLinks.map((link) => (
                    <a
                      key={link.clothingItemId}
                      href={link.affiliateUrl}
                      target="_blank"
                      rel="noopener noreferrer nofollow sponsored"
                      className="flex items-center justify-between gap-2 rounded-xl border bg-card px-3 py-2 text-xs transition hover:border-emerald-500 hover:bg-emerald-50/40"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">{link.itemName}</p>
                        <p className="text-[11px] text-muted-foreground">
                          Size {link.selectedSize} • {link.platform}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 font-bold text-emerald-700">
                        {formatInr(link.priceInr)}
                        <ExternalLink className="h-3 w-3" />
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-12">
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
              <Card className="sticky top-24 border-emerald-500/30 bg-gradient-to-b from-card to-emerald-50/25">
                <CardHeader>
                  <CardTitle className="text-lg">Price Breakdown</CardTitle>
                  <CardDescription>
                    Lowest in-stock totals updated for your active sizes.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Items in Outfit</span>
                      <span className="font-semibold">{cart.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Combined MRP</span>
                      <span className="text-muted-foreground line-through">
                        {formatInr(summary.totalMrpInr)}
                      </span>
                    </div>
                    <div className="flex justify-between text-emerald-700">
                      <span>Savings vs MRP</span>
                      <span className="font-semibold">-{formatInr(summary.savingsVsMrpInr)}</span>
                    </div>
                    <div className="flex justify-between text-emerald-700">
                      <span>Saved vs Pricier Stores</span>
                      <span className="font-semibold">{formatInr(summary.totalSavingsInr)}</span>
                    </div>
                  </div>

                  <div className="border-t pt-3">
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Best Outfit Total
                    </p>
                    <p className="mt-1 text-3xl font-extrabold text-foreground">
                      {formatInr(summary.totalBestInr)}
                    </p>
                  </div>

                  <p className="rounded-lg border bg-muted/40 p-2.5 text-[11px] leading-relaxed text-muted-foreground">
                    <strong>Affiliate Note:</strong> Outbound Buy links include Amazon Associates /
                    CueLinks tracking at no added cost to you.
                  </p>

                  <Button asChild variant="outline" className="w-full">
                    <Link href="/eras">Add More Era Pieces</Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
