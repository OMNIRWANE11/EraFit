'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { FilterX, ShoppingBag, Sparkles, Wand2 } from 'lucide-react';
import { ClothingCard } from '@/components/eras/ClothingCard';
import { EraHistoryPanel } from '@/components/eras/EraHistoryPanel';
import { Button } from '@/components/ui/button';
import { Tabs } from '@/components/ui/tabs';
import { api } from '@/lib/api';
import { CATEGORIES, cn, OCCASIONS } from '@/lib/utils';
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
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col gap-5 border-b border-white/[0.08] pb-7 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D8B979]">
            Generational Fashion Timeline
          </p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight text-[#F5F1E8] sm:text-5xl">
            Era Style Catalog &amp; History
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#9A958C]">
            Study each decade&apos;s cultural evolution and assemble complete head-to-toe archival
            looks.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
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
              <Sparkles className="h-4 w-4 text-[#D8B979]" />
              Try in Fit Studio ({cart.filter((c) => c.isEquippedOnMannequin).length})
            </Link>
          </Button>
        </div>
      </div>

      {/* Era Underline Tabs */}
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

      {/* Minimalist Filter Bar */}
      <div className="flex flex-col gap-4 rounded-md border border-white/[0.08] bg-[#111115] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#9A958C]">
            Gender
          </span>
          {(['All', 'Male', 'Female'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGenderFilter(g)}
              className={cn(
                'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
                genderFilter === g
                  ? 'border-[#D8B979] bg-[#D8B979] font-semibold text-[#0A0A0C]'
                  : 'border-white/[0.08] bg-[#18181E] text-[#9A958C] hover:border-[#D8B979]/35 hover:text-[#F5F1E8]'
              )}
            >
              {g}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-medium uppercase tracking-[0.16em] text-[#9A958C]">
            Slot
          </span>
          <button
            type="button"
            onClick={() => setCategoryFilter('All')}
            className={cn(
              'rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
              categoryFilter === 'All'
                ? 'border-[#D8B979] bg-[#D8B979] font-semibold text-[#0A0A0C]'
                : 'border-white/[0.08] bg-[#18181E] text-[#9A958C] hover:text-[#F5F1E8]'
            )}
          >
            All Slots
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={cn(
                'rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
                categoryFilter === cat
                  ? 'border-[#D8B979] bg-[#D8B979] font-semibold text-[#0A0A0C]'
                  : 'border-white/[0.08] bg-[#18181E] text-[#9A958C] hover:border-[#D8B979]/35 hover:text-[#F5F1E8]'
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#9A958C]">
            Occasion
          </span>
          <select
            aria-label="Filter by occasion"
            value={occasionFilter}
            onChange={(e) => setOccasionFilter(e.target.value)}
            className="h-8 rounded-md border border-white/[0.1] bg-[#18181E] px-2.5 text-xs font-medium text-[#F5F1E8] focus:border-[#D8B979]/55 focus:outline-none"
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
              className="gap-1 text-xs text-[#9A958C]"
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
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-80 animate-pulse rounded-md border border-white/[0.08] bg-[#111115]"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-white/[0.12] bg-[#111115] p-12 text-center">
          <p className="font-serif text-2xl font-semibold text-[#F5F1E8]">
            No items match these filters in {activeEra?.decadeLabel}
          </p>
          <p className="mt-1 text-sm text-[#9A958C]">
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
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-[#D8B979]/25 bg-[#111115] p-5">
          <div>
            <p className="font-serif text-xl font-semibold text-[#F5F1E8]">
              {cart.length} {cart.length === 1 ? 'piece' : 'pieces'} in your Outfit Cart
            </p>
            <p className="text-xs text-[#9A958C]">
              Try selected looks inside the Fit Studio or compare cheapest INR prices.
            </p>
          </div>
          <div className="flex gap-2.5">
            <Button asChild variant="outline" className="gap-1.5">
              <Link href="/try-on">
                <Sparkles className="h-4 w-4 text-[#D8B979]" />
                Fit Studio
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
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#9A958C] sm:px-6 lg:px-8">
          Loading generational archive...
        </div>
      }
    >
      <EraCatalogContent />
    </React.Suspense>
  );
}
