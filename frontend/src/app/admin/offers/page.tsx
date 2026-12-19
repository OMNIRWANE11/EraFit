'use client';

import * as React from 'react';
import { CheckCircle2, RefreshCw, Save, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api';
import { PLATFORM_ORDER } from '@/lib/pricing';
import { cn, formatCheckedTimestamp, SIZES } from '@/lib/utils';
import { useEraFitStore } from '@/store/useEraFitStore';
import {
  ClothingItem,
  ClothingSize,
  Era,
  PlatformName,
  PriceSyncReport,
} from '@/types/erafit';

interface EditableStoreOffer {
  platform: PlatformName;
  productUrl: string;
  priceInr: number;
  mrpInr: number;
  inStock: boolean;
  availableSizes: ClothingSize[];
  deliveryEstimate: string;
  affiliateUrl: string;
  lastCheckedAt?: string;
}

export default function AdminOffersPage() {
  const pushToast = useEraFitStore((s) => s.pushToast);

  const [eras, setEras] = React.useState<Era[]>([]);
  const [items, setItems] = React.useState<ClothingItem[]>([]);
  const [selectedEra, setSelectedEra] = React.useState<string>('1970s');
  const [selectedItemId, setSelectedItemId] = React.useState<string>('');
  const [draftOffers, setDraftOffers] = React.useState<EditableStoreOffer[]>([]);

  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [syncing, setSyncing] = React.useState(false);
  const [lastSyncReport, setLastSyncReport] = React.useState<PriceSyncReport | null>(null);

  const loadCatalog = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listManageOffers();
      setEras(res.eras);
      setItems(res.items);
      if (res.items.length > 0 && !selectedItemId) {
        const firstInEra = res.items.find((i) => i.eraSlug === selectedEra) || res.items[0];
        setSelectedEra(firstInEra.eraSlug || '1970s');
        setSelectedItemId(firstInEra.id);
      }
    } catch (err) {
      pushToast({
        title: 'Load failed',
        description: err instanceof Error ? err.message : 'Could not fetch offers.',
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [pushToast, selectedEra, selectedItemId]);

  React.useEffect(() => {
    void loadCatalog();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const eraItems = React.useMemo(
    () => items.filter((i) => i.eraSlug === selectedEra || i.era?.slug === selectedEra),
    [items, selectedEra]
  );

  React.useEffect(() => {
    if (eraItems.length > 0 && !eraItems.some((i) => i.id === selectedItemId)) {
      setSelectedItemId(eraItems[0].id);
    }
  }, [eraItems, selectedItemId]);

  const activeItem = React.useMemo(
    () => items.find((i) => i.id === selectedItemId) || null,
    [items, selectedItemId]
  );

  React.useEffect(() => {
    if (!activeItem) return;
    const mapped: EditableStoreOffer[] = PLATFORM_ORDER.map((platform) => {
      const existing = activeItem.offers.find((o) => o.platform === platform);
      return {
        platform,
        productUrl: existing?.productUrl || existing?.affiliateUrl || '',
        priceInr: existing?.priceInr ?? 999,
        mrpInr: existing?.mrpInr ?? 1299,
        inStock: existing?.inStock ?? true,
        availableSizes: existing?.availableSizes ?? ['S', 'M', 'L', 'XL'],
        deliveryEstimate: existing?.deliveryEstimate ?? '2-4 days',
        affiliateUrl: existing?.affiliateUrl ?? '',
        lastCheckedAt: existing?.lastCheckedAt,
      };
    });
    setDraftOffers(mapped);
  }, [activeItem]);

  function updateOfferField<K extends keyof EditableStoreOffer>(
    platform: PlatformName,
    field: K,
    value: EditableStoreOffer[K]
  ) {
    setDraftOffers((prev) =>
      prev.map((o) => (o.platform === platform ? { ...o, [field]: value } : o))
    );
  }

  function toggleSize(platform: PlatformName, size: ClothingSize) {
    setDraftOffers((prev) =>
      prev.map((o) => {
        if (o.platform !== platform) return o;
        const exists = o.availableSizes.includes(size);
        const nextSizes = exists
          ? o.availableSizes.filter((s) => s !== size)
          : [...o.availableSizes, size];
        return { ...o, availableSizes: nextSizes };
      })
    );
  }

  async function handleSaveOffers(e: React.FormEvent) {
    e.preventDefault();
    if (!activeItem) return;
    setSaving(true);
    try {
      const res = await api.saveManageOffers(
        activeItem.id,
        draftOffers.map((o) => ({
          platform: o.platform,
          productUrl: o.productUrl,
          priceInr: Number(o.priceInr) || 199,
          mrpInr: Number(o.mrpInr) || Number(o.priceInr) || 199,
          availableSizes: o.availableSizes,
          inStock: o.inStock,
          deliveryEstimate: o.deliveryEstimate,
        }))
      );
      setItems((prev) => prev.map((it) => (it.id === res.item.id ? res.item : it)));
      pushToast({
        title: 'Store offers saved to PostgreSQL',
        description: `Updated affiliate links & INR prices for ${res.item.name}`,
      });
    } catch (err) {
      pushToast({
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Check URL and price values.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleTriggerSync() {
    setSyncing(true);
    try {
      const res = await api.triggerPriceSync();
      setLastSyncReport(res.report);
      await loadCatalog();
      pushToast({
        title: 'Price Sync Worker Complete',
        description: `Validated ${res.report.validUrlsCount}/${res.report.syncedOffersCount} offers.`,
      });
    } catch (err) {
      pushToast({
        title: 'Sync failed',
        description: err instanceof Error ? err.message : 'Could not run sync worker.',
        variant: 'error',
      });
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-5 border-b border-white/[0.08] pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D8B979]">
            Offer &amp; Affiliate Index
          </p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight text-[#F5F1E8]">
            Manage Store URLs, INR Prices &amp; Sizes
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#9A958C]">
            Configure Amazon, Flipkart, Myntra, and Meesho product links; EraFit automatically
            appends your Amazon Associates tag &amp; CueLinks sub-ID.
          </p>
        </div>

        <Button
          type="button"
          size="lg"
          variant="outline"
          disabled={syncing}
          onClick={() => void handleTriggerSync()}
          className="gap-2"
        >
          <RefreshCw className={cn('h-4 w-4 text-[#D8B979]', syncing && 'animate-spin')} />
          {syncing ? 'Running Price Sync...' : 'Trigger Price Sync'}
        </Button>
      </div>

      {lastSyncReport && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-emerald-400/30 bg-emerald-950/50 px-4 py-3 text-xs text-emerald-200">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 text-emerald-300" />
            Last manual sync completed: {lastSyncReport.syncedOffersCount} offers checked across{' '}
            {lastSyncReport.itemsEvaluated} items ({lastSyncReport.validUrlsCount} valid URLs).
          </div>
          <span className="font-mono">{formatCheckedTimestamp(lastSyncReport.syncedAt)}</span>
        </div>
      )}

      {/* Era & Clothing Item Selectors */}
      <div className="grid gap-4 rounded-md border border-white/[0.08] bg-[#111115] p-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="admin-era-select" className="text-xs uppercase tracking-wider text-[#9A958C]">
            01 / Select Fashion Era
          </Label>
          <select
            id="admin-era-select"
            value={selectedEra}
            onChange={(e) => setSelectedEra(e.target.value)}
            className="h-10 w-full rounded-md border border-white/[0.1] bg-[#18181E] px-3 text-sm font-medium text-[#F5F1E8] focus:border-[#D8B979]/55 focus:outline-none"
          >
            {eras.map((era) => (
              <option key={era.slug} value={era.slug}>
                {era.decadeLabel} — {era.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="admin-item-select" className="text-xs uppercase tracking-wider text-[#9A958C]">
            02 / Select Clothing Item
          </Label>
          <select
            id="admin-item-select"
            value={selectedItemId}
            onChange={(e) => setSelectedItemId(e.target.value)}
            className="h-10 w-full rounded-md border border-white/[0.1] bg-[#18181E] px-3 text-sm font-medium text-[#F5F1E8] focus:border-[#D8B979]/55 focus:outline-none"
          >
            {eraItems.map((item) => (
              <option key={item.id} value={item.id}>
                [{item.category}] {item.name} ({item.gender})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4 Store Editors */}
      {loading || !activeItem ? (
        <div className="h-64 animate-pulse rounded-md border border-white/[0.08] bg-[#111115]" />
      ) : (
        <form onSubmit={handleSaveOffers} className="space-y-6">
          <div className="grid gap-5 lg:grid-cols-2">
            {draftOffers.map((offer) => (
              <div
                key={offer.platform}
                className="overflow-hidden rounded-md border border-white/[0.08] bg-[#111115]"
              >
                <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#18181E]/60 px-5 py-3.5">
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-[#F5F1E8]">
                      {offer.platform}
                    </h2>
                    <p className="text-xs text-[#9A958C]">
                      Last checked: {formatCheckedTimestamp(offer.lastCheckedAt)}
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-white/[0.1] bg-[#18181E] px-3 py-1.5 text-xs font-medium text-[#F5F1E8]">
                    <input
                      type="checkbox"
                      checked={offer.inStock}
                      onChange={(e) =>
                        updateOfferField(offer.platform, 'inStock', e.target.checked)
                      }
                      className="h-3.5 w-3.5 accent-[#D8B979]"
                    />
                    In Stock
                  </label>
                </div>

                <div className="space-y-4 p-5">
                  <div className="space-y-1.5">
                    <Label htmlFor={`url-${offer.platform}`} className="text-xs text-[#9A958C]">
                      Product URL
                    </Label>
                    <Input
                      id={`url-${offer.platform}`}
                      type="url"
                      placeholder={`https://www.${offer.platform.toLowerCase()}.com/...`}
                      value={offer.productUrl}
                      onChange={(e) =>
                        updateOfferField(offer.platform, 'productUrl', e.target.value)
                      }
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor={`price-${offer.platform}`} className="text-xs text-[#9A958C]">
                        Price (₹)
                      </Label>
                      <Input
                        id={`price-${offer.platform}`}
                        type="number"
                        min={1}
                        value={offer.priceInr}
                        onChange={(e) =>
                          updateOfferField(offer.platform, 'priceInr', Number(e.target.value))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`mrp-${offer.platform}`} className="text-xs text-[#9A958C]">
                        MRP (₹)
                      </Label>
                      <Input
                        id={`mrp-${offer.platform}`}
                        type="number"
                        min={1}
                        value={offer.mrpInr}
                        onChange={(e) =>
                          updateOfferField(offer.platform, 'mrpInr', Number(e.target.value))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`del-${offer.platform}`} className="text-xs text-[#9A958C]">
                        Delivery
                      </Label>
                      <Input
                        id={`del-${offer.platform}`}
                        value={offer.deliveryEstimate}
                        onChange={(e) =>
                          updateOfferField(offer.platform, 'deliveryEstimate', e.target.value)
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs text-[#9A958C]">Available Sizes</Label>
                    <div className="flex flex-wrap gap-1.5">
                      {SIZES.map((sz) => {
                        const checked = offer.availableSizes.includes(sz);
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => toggleSize(offer.platform, sz)}
                            className={cn(
                              'h-8 min-w-10 rounded-md border px-2.5 text-xs font-medium transition-colors',
                              checked
                                ? 'border-[#D8B979] bg-[#D8B979] font-semibold text-[#0A0A0C]'
                                : 'border-white/[0.08] bg-[#18181E] text-[#9A958C] hover:text-[#F5F1E8]'
                            )}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {offer.affiliateUrl && (
                    <div className="rounded-md border border-white/[0.08] bg-[#18181E] p-3 text-[11px] text-[#9A958C]">
                      <span className="inline-flex items-center gap-1 font-medium text-[#F5F1E8]">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                        Generated Affiliate URL:
                      </span>
                      <p className="mt-0.5 break-all font-mono">{offer.affiliateUrl}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={saving} className="gap-2">
              <Save className="h-4 w-4" />
              {saving ? 'Saving to Supabase...' : `Save 4 Store Offers for "${activeItem.name}"`}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
