'use client';

import * as React from 'react';
import Link from 'next/link';
import { Box, IndianRupee, ShoppingBag, Sparkles, Trash2 } from 'lucide-react';
import { PriceComparisonCard } from '@/components/cart/PriceComparisonCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { computeCartSummary } from '@/lib/pricing';
import { formatInr } from '@/lib/utils';
import { useEraFitStore } from '@/store/useEraFitStore';

export default function CartPage() {
  const { cart, updateCartItem, removeCartItem, clearCart } = useEraFitStore();
  const summary = React.useMemo(() => computeCartSummary(cart), [cart]);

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
            Select your size per piece to dynamically uncover the cheapest in-stock offer across
            Amazon, Flipkart, Myntra, and Meesho.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="gap-1.5">
            <Link href="/try-on">
              <Box className="h-4 w-4 text-primary" />
              3D Mannequin Studio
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
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8 xl:col-span-9">
            {cart.map((entry) => (
              <PriceComparisonCard
                key={entry.id}
                cartItem={entry}
                onSizeChange={(id, size) =>
                  void updateCartItem(id, { selectedSize: size })
                }
                onRemove={(id) => void removeCartItem(id)}
              />
            ))}
          </div>

          {/* Summary Sidebar */}
          <div className="lg:col-span-4 xl:col-span-3">
            <Card className="sticky top-24 border-emerald-500/30 bg-gradient-to-b from-card to-emerald-50/30">
              <CardHeader>
                <Badge variant="success" className="mb-1 w-fit gap-1">
                  <Sparkles className="h-3 w-3" />
                  Smart Checkout Summary
                </Badge>
                <CardTitle>Total Best Outfit Price</CardTitle>
                <CardDescription>
                  Combining the lowest in-stock price per item for your chosen sizes.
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
                    <span className="font-semibold">-{formatInr(summary.savingsVsMrp)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span>Saved by Comparing</span>
                    <span className="font-semibold">
                      {formatInr(summary.savingsVsHighestPlatform)}
                    </span>
                  </div>
                </div>

                <div className="border-t pt-3">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Lowest In-Stock Total
                  </p>
                  <p className="mt-1 text-3xl font-extrabold text-foreground">
                    {formatInr(summary.totalBestInr)}
                  </p>
                  {summary.unavailableCount > 0 && (
                    <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs font-medium text-amber-800">
                      {summary.unavailableCount} item(s) currently out of stock in the selected
                      size — try another size to include them.
                    </p>
                  )}
                </div>

                <Button asChild variant="outline" className="w-full">
                  <Link href="/eras">Add More Era Pieces</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
