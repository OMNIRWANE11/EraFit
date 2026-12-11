'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Eye, EyeOff, Shirt, ShoppingBag, Sparkles, Wand2 } from 'lucide-react';
import { ProfileManager } from '@/components/tryon/ProfileManager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useEraFitStore } from '@/store/useEraFitStore';
import { ClothingCategory, ClothingItem } from '@/types/erafit';

const MannequinScene = dynamic(() => import('@/components/tryon/MannequinScene'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[520px] items-center justify-center rounded-2xl border bg-muted/50 text-sm text-muted-foreground sm:h-[600px]">
      Loading 3D Mannequin Studio...
    </div>
  ),
});

const SAMPLE_70S_IDS = [
  'item-70s-hat',
  'item-70s-top-m',
  'item-70s-outer',
  'item-70s-bottom-m',
  'item-70s-socks',
  'item-70s-shoes',
];

export default function TryOnStudioPage() {
  const { draftMeasurements, cart, updateCartItem, acquireStyle } = useEraFitStore();
  const [loadingSample, setLoadingSample] = React.useState(false);

  const equippedItems = React.useMemo(() => {
    const map: Partial<Record<ClothingCategory, ClothingItem>> = {};
    for (const entry of cart) {
      if (entry.isEquippedOnMannequin && entry.clothingItem) {
        map[entry.clothingItem.category] = entry.clothingItem;
      }
    }
    return map;
  }, [cart]);

  async function handleLoadSampleOutfit() {
    setLoadingSample(true);
    try {
      await acquireStyle(SAMPLE_70S_IDS);
    } finally {
      setLoadingSample(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge variant="secondary" className="mb-2 gap-1">
            <Sparkles className="h-3 w-3 text-primary" />
            Parametric 3D Try-On Studio
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight">3D Mannequin Fit Studio</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Resize your proportions in real time, switch saved measurement profiles, and toggle
            items from your Outfit Cart.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/eras">Browse Eras</Link>
          </Button>
          <Button asChild className="gap-1.5">
            <Link href="/cart">
              <ShoppingBag className="h-4 w-4" />
              Go to Cart ({cart.length})
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* 3D Canvas + Equipped Wardrobe Toggles */}
        <div className="space-y-5 lg:col-span-7 xl:col-span-8">
          <MannequinScene
            measurements={draftMeasurements}
            equippedItems={equippedItems}
          />

          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Shirt className="h-4 w-4 text-primary" />
                    Outfit Cart Garment Toggles
                  </CardTitle>
                  <CardDescription>
                    Toggle items on or off your 3D mannequin. Equipping another item in the same
                    slot automatically swaps it.
                  </CardDescription>
                </div>
                {cart.length === 0 && (
                  <Button
                    type="button"
                    size="sm"
                    className="gap-1.5"
                    disabled={loadingSample}
                    onClick={handleLoadSampleOutfit}
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    {loadingSample ? 'Loading...' : 'Load 1970s Starter Look'}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {cart.length === 0 ? (
                <div className="rounded-xl border border-dashed bg-muted/40 p-6 text-center">
                  <p className="text-sm font-medium">Your Outfit Cart is empty.</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Visit the{' '}
                    <Link href="/eras" className="font-semibold text-primary underline">
                      Era Catalog
                    </Link>{' '}
                    and click &ldquo;Acquire Entire Style&rdquo; or load the 1970s starter look
                    above.
                  </p>
                </div>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {cart.map((entry) => {
                    const item = entry.clothingItem;
                    if (!item) return null;
                    const active = entry.isEquippedOnMannequin;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() =>
                          void updateCartItem(entry.id, {
                            isEquippedOnMannequin: !active,
                          })
                        }
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-primary bg-primary/5 ring-1 ring-primary/25'
                            : 'bg-card opacity-75 hover:opacity-100'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className="h-8 w-8 shrink-0 rounded-lg border border-black/15"
                            style={{ backgroundColor: item.colorHex }}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{item.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {item.category} • Size {entry.selectedSize}
                            </p>
                          </div>
                        </div>
                        <Badge
                          variant={active ? 'default' : 'outline'}
                          className="shrink-0 gap-1"
                        >
                          {active ? (
                            <>
                              <Eye className="h-3 w-3" />
                              On
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3 w-3" />
                              Off
                            </>
                          )}
                        </Badge>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Sidebar: Profile Switcher (Max 5) + Live Parametric Sliders */}
        <div className="lg:col-span-5 xl:col-span-4">
          <ProfileManager />
        </div>
      </div>
    </div>
  );
}
