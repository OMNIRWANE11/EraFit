'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { FilterX, ShoppingBag, Sparkles, Wand2 } from 'lucide-react';
import { ClothingCard } from '@/components/eras/ClothingCard';
import { EraHistoryPanel } from '@/components/eras/EraHistoryPanel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs } from '@/components/ui/tabs';
import { api } from '@/lib/api';
import { CATEGORIES, OCCASIONS } from '@/lib/utils';
import { useEraFitStore } from '@/store/useEraFitStore';
import { ClothingCategory, ClothingItem, Era } from '@/types/erafit';

function EraCatalogContent() {
  const searchParams = useSearchParams();
  const initialEra = searchParams.get('era') || '1970s';
  const initialOccasion = searchParams.get('occasion') || 'All';
  const initialCategory = searchParams.get('category') || 'All';

  const { user, cart, addToCart, acquireStyle } = useEraFitStore();

  const [eras, setEras] = React.useState<Era[]>([]);
  const [selectedEraSlug, setSelectedEraSlug] = React.useState<string>(initialEra);
  const [genderFilter, setGenderFilter] = React.useState<'All' | 'Male' | 'Female'>('All');
  const [occasionFilter, setOccasionFilter] = React.useState<string>(initialOccasion);
  const [categoryFilter, setCategoryFilter] = React.useState<string>(initialCategory);

  const [activeEra, setActiveEra] = React.useState<Era | null>(null);
  const [items, setItems] = React.useState<ClothingItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [acquiring, setAcquiring] = React.useState(false);

  React.useEffect(() => {
    const qEra = searchParams.get('era');
    const qOcc = searchParams.get('occasion');
    const qCat = searchParams.get('category');
    if (qEra) setSelectedEraSlug(qEra);
    if (qOcc) setOccasionFilter(qOcc);
    if (qCat) setCategoryFilter(qCat);
  }, [searchParams]);

  React.useEffect(() => {
    api
      .listEras()
      .then((res) => {
        setEras(res.eras);
      })
      .catch((err) => console.error('Failed to load eras:', err));
  }, []);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getEra(selectedEraSlug, {
        gender: genderFilter,
        occasion: occasionFilter !== 'All' ? occasionFilter : undefined,
        category: categoryFilter !== 'All' ? categoryFilter : undefined,
      })
      .then((res) => {
        if (!active) return;
        setActiveEra(res.era);
        setItems(res.items);
      })
      .catch((err) => console.error('Failed to load era items:', err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedEraSlug, genderFilter, occasionFilter, categoryFilter]);

  const cartItemIds = React.useMemo(
    () => new Set(cart.map((c) => c.clothingItemId)),
    [cart]
  );

  // Pick one item per head-to-toe slot so "Acquire Entire Style" forms a complete wearable outfit
  async function handleAcquireEntireStyle() {
    if (items.length === 0) return;
    setAcquiring(true);
    try {
      const preferredGender =
        genderFilter !== 'All'
          ? genderFilter
          : user?.gender === 'Male' || user?.gender === 'Female'
          ? user.gender
          : 'Male';

      const pickedIds: string[] = [];
      for (const cat of CATEGORIES as ClothingCategory[]) {
        const candidates = items.filter((i) => i.category === cat);
        if (candidates.length === 0) continue;
        const match =
          candidates.find((c) => c.gender === preferredGender) ||
          candidates.find((c) => c.gender === 'Unisex') ||
          candidates[0];
        pickedIds.push(match.id);
      }

      const idsToAdd = pickedIds.length > 0 ? pickedIds : items.map((i) => i.id);
      await acquireStyle(idsToAdd);
    } finally {
      setAcquiring(false);
    }
  }

  const hasSubFilters =
    genderFilter !== 'All' || occasionFilter !== 'All' || categoryFilter !== 'All';

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      {/* Page Header & Era Selector */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <Badge variant="secondary" className="mb-2 gap-1">
            <Sparkles className="h-3 w-3 text-primary" />
            Generational Fashion Timeline
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Era Style Catalog &amp; History
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose an era to read its cultural evolution and assemble a head-to-toe outfit.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="lg"
            className="gap-2"
            disabled={loading || items.length === 0 || acquiring}
            onClick={handleAcquireEntireStyle}
          >
            <Wand2 className="h-4 w-4" />
            {acquiring ? 'Acquiring Style...' : 'Acquire Entire Style'}
          </Button>
          <Button asChild variant="outline" size="lg" className="gap-2">
            <Link href="/try-on">
              <Sparkles className="h-4 w-4 text-primary" />
              Try in Studio ({cart.filter((c) => c.isEquippedOnMannequin).length})
            </Link>
          </Button>
        </div>
      </div>

      {/* Era Tabs */}
      {eras.length > 0 && (
        <Tabs
          value={selectedEraSlug}
          onValueChange={setSelectedEraSlug}
          items={eras.map((e) => ({
            value: e.slug,
            label: e.decadeLabel,
            badge: e.itemCount ? `${e.itemCount}` : undefined,
          }))}
        />
      )}

      {/* Era History Panel */}
      {activeEra && <EraHistoryPanel era={activeEra} />}

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Gender:
          </span>
          {(['All', 'Male', 'Female'] as const).map((g) => (
            <Button
              key={g}
              type="button"
              size="sm"
              variant={genderFilter === g ? 'default' : 'outline'}
              onClick={() => setGenderFilter(g)}
            >
              {g}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Slot:
          </span>
          <Button
            type="button"
            size="sm"
            variant={categoryFilter === 'All' ? 'secondary' : 'ghost'}
            onClick={() => setCategoryFilter('All')}
          >
            All Slots
          </Button>
          {CATEGORIES.map((cat) => (
            <Button
              key={cat}
              type="button"
              size="sm"
              variant={categoryFilter === cat ? 'default' : 'outline'}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Occasion:
          </span>
          <select
            aria-label="Filter by occasion"
            value={occasionFilter}
            onChange={(e) => setOccasionFilter(e.target.value)}
            className="h-8 rounded-lg border border-input bg-card px-2.5 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="All">All Occasions</option>
            {OCCASIONS.map((o) => (
              <option key={o.tag} value={o.tag}>
                {o.tag}
              </option>
            ))}
          </select>

          {hasSubFilters && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="gap-1 text-xs text-muted-foreground"
              onClick={() => {
                setGenderFilter('All');
                setOccasionFilter('All');
                setCategoryFilter('All');
              }}
            >
              <FilterX className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Head-to-Toe Item Grid */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-80 animate-pulse rounded-2xl border bg-muted/50" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed bg-card p-12 text-center">
          <p className="text-lg font-semibold">No items match these filters in {activeEra?.decadeLabel}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try clearing the occasion or slot filter, or switch decades above.
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-4"
            onClick={() => {
              setGenderFilter('All');
              setOccasionFilter('All');
              setCategoryFilter('All');
            }}
          >
            Show All {activeEra?.decadeLabel} Items
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <ClothingCard
              key={item.id}
              item={item}
              inCart={cartItemIds.has(item.id)}
              onAdd={(id) => void addToCart(id, 'M')}
            />
          ))}
        </div>
      )}

      {cart.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-primary/5 p-5">
          <div>
            <p className="font-semibold text-foreground">
              {cart.length} {cart.length === 1 ? 'item' : 'items'} in your Outfit Cart
            </p>
            <p className="text-xs text-muted-foreground">
              Preview your pieces in the AI Model Studio or compare cheapest INR prices.
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline" className="gap-1.5">
              <Link href="/try-on">
                <Sparkles className="h-4 w-4 text-primary" />
                AI Model Studio
              </Link>
            </Button>
            <Button asChild className="gap-1.5">
              <Link href="/cart">
                <ShoppingBag className="h-4 w-4" />
                Compare INR Prices
              </Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ErasPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-muted-foreground sm:px-6">
          Loading generational catalog...
        </div>
      }
    >
      <EraCatalogContent />
    </React.Suspense>
  );
}
