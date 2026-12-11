'use client';

import * as React from 'react';
import { CheckCircle2, RefreshCw, Save, ShieldCheck, Store } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PLATFORM_ORDER } from '@/lib/pricing';
import { cn, formatCheckedTimestamp, SIZES } from '@/lib/utils';
import { api } from '@/lib/api';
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
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge variant="secondary" className="mb-2 gap-1">
            <Store className="h-3 w-3 text-primary" />
            Admin Offer &amp; Affiliate Studio
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Manage Store URLs, INR Prices &amp; Sizes
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Paste real Amazon, Flipkart, Myntra, and Meesho product links; EraFit automatically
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
          <RefreshCw className={cn('h-4 w-4 text-primary', syncing && 'animate-spin')} />
          {syncing ? 'Running Price Sync...' : 'Trigger Price Sync'}
        </Button>
      </div>

      {lastSyncReport && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-300 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Last manual sync completed: {lastSyncReport.syncedOffersCount} offers checked across{' '}
            {lastSyncReport.itemsEvaluated} items ({lastSyncReport.validUrlsCount} valid URLs).
          </div>
          <span className="font-mono">{formatCheckedTimestamp(lastSyncReport.syncedAt)}</span>
        </div>
      )}

      {/* Era & Clothing Item Selectors */}
      <Card>
        <CardContent className="grid gap-4 p-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="admin-era-select">1. Select Fashion Era</Label>
            <select
              id="admin-era-select"
              value={selectedEra}
              onChange={(e) => setSelectedEra(e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium"
            >
              {eras.map((era) => (
                <option key={era.slug} value={era.slug}>
                  {era.decadeLabel} — {era.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-item-select">2. Select Clothing Item</Label>
            <select
              id="admin-item-select"
              value={selectedItemId}
              onChange={(e) => setSelectedItemId(e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium"
            >
              {eraItems.map((item) => (
                <option key={item.id} value={item.id}>
                  [{item.category}] {item.name} ({item.gender})
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* 4 Store Editors */}
      {loading || !activeItem ? (
        <div className="h-64 animate-pulse rounded-2xl border bg-muted/40" />
      ) : (
        <form onSubmit={handleSaveOffers} className="space-y-5">
          <div className="grid gap-4 lg:grid-cols-2">
            {draftOffers.map((offer) => (
              <Card key={offer.platform}>
                <CardHeader className="border-b bg-muted/25 pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{offer.platform}</CardTitle>
                      <CardDescription>
                        Last checked: {formatCheckedTimestamp(offer.lastCheckedAt)}
                      </CardDescription>
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={offer.inStock}
                        onChange={(e) =>
                          updateOfferField(offer.platform, 'inStock', e.target.checked)
                        }
                        className="h-4 w-4 accent-emerald-600"
                      />
                      In Stock
                    </label>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 pt-4">
                  <div className="space-y-1.5">
                    <Label htmlFor={`url-${offer.platform}`}>Product URL</Label>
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
                      <Label htmlFor={`price-${offer.platform}`}>Price (₹)</Label>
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
                      <Label htmlFor={`mrp-${offer.platform}`}>MRP (₹)</Label>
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
                      <Label htmlFor={`del-${offer.platform}`}>Delivery</Label>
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
                    <Label>Available Sizes</Label>
                    <div className="flex flex-wrap gap-2">
                      {SIZES.map((sz) => {
                        const checked = offer.availableSizes.includes(sz);
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => toggleSize(offer.platform, sz)}
                            className={cn(
                              'h-8 min-w-10 rounded-lg border px-2.5 text-xs font-bold transition',
                              checked
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'bg-card text-muted-foreground hover:bg-muted'
                            )}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {offer.affiliateUrl && (
                    <div className="rounded-lg border bg-muted/40 p-2.5 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                        Generated Affiliate URL:
                      </span>
                      <p className="mt-0.5 break-all font-mono">{offer.affiliateUrl}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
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
