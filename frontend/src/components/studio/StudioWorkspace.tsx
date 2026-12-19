'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Check,
  History,
  Pencil,
  Ruler,
  Shirt,
  ShoppingBag,
  Sparkles,
  UserCheck,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { TryOnCanvas } from '@/components/studio/TryOnCanvas';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs } from '@/components/ui/tabs';
import { api, ApiError } from '@/lib/api';
import {
  FashionModel,
  FitPreference,
  studioApi,
  StylingOption,
  TryOnResult,
  TryOnScene,
  UserStudioQuota,
} from '@/lib/studioApi';
import { cn } from '@/lib/utils';
import { useEraFitStore } from '@/store/useEraFitStore';
import { ClothingItem, ClothingSize, Era } from '@/types/erafit';

const FIT_OPTIONS: Array<{ value: FitPreference; label: string }> = [
  { value: 'SLIM', label: 'Slim' },
  { value: 'REGULAR', label: 'Regular' },
  { value: 'OVERSIZED', label: 'Oversized' },
];

const STYLING_OPTIONS: Array<{ value: StylingOption; label: string }> = [
  { value: 'DEFAULT', label: 'Default' },
  { value: 'TUCKED', label: 'Tucked' },
  { value: 'UNTUCKED', label: 'Untucked' },
  { value: 'SLEEVES_ROLLED', label: 'Sleeves Rolled' },
];

function formatFeetInches(heightCm: number): string {
  const totalInches = Math.round(heightCm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}"`;
}

function sourceBadgeLabel(sourceType: FashionModel['sourceType']): string {
  switch (sourceType) {
    case 'PRESET':
      return 'Preset Model';
    case 'CUSTOM_AI':
      return 'Custom AI Twin';
    case 'UPLOADED':
      return 'Uploaded Photo';
  }
}

function undertoneDotColor(undertone: FashionModel['undertone']): string {
  switch (undertone) {
    case 'WARM':
      return '#D97706';
    case 'COOL':
      return '#3B82F6';
    default:
      return '#10B981';
  }
}

interface StudioWorkspaceProps {
  /** Optional hook for Prompt 4 dedicated model switcher/creator modals */
  onOpenModelSelector?: () => void;
  /** Optional hook for Prompt 4 dedicated measurement editor modal */
  onOpenEditMeasurements?: (model: FashionModel) => void;
}

export function StudioWorkspace({
  onOpenModelSelector,
  onOpenEditMeasurements,
}: StudioWorkspaceProps) {
  const { user, initialized, cart, acquireStyle, pushToast } = useEraFitStore();

  const [models, setModels] = React.useState<FashionModel[]>([]);
  const [quota, setQuota] = React.useState<UserStudioQuota | null>(null);
  const [activeModelId, setActiveModelId] = React.useState<string>('');
  const [loadingModels, setLoadingModels] = React.useState(true);

  const [eras, setEras] = React.useState<Era[]>([]);
  const [selectedEraSlug, setSelectedEraSlug] = React.useState<string>('1970s');
  const [eraItems, setEraItems] = React.useState<ClothingItem[]>([]);
  const [loadingItems, setLoadingItems] = React.useState(true);
  const [genderFilter, setGenderFilter] = React.useState<'MATCH' | 'ALL'>('MATCH');

  const [selectedGarments, setSelectedGarments] = React.useState<ClothingItem[]>([]);
  const [fitPreference, setFitPreference] = React.useState<FitPreference>('REGULAR');
  const [stylingOption, setStylingOption] = React.useState<StylingOption>('DEFAULT');
  const [selectedScene, setSelectedScene] = React.useState<TryOnScene>('STUDIO');

  const [tryOnResult, setTryOnResult] = React.useState<TryOnResult | null>(null);
  const [isCachedResult, setIsCachedResult] = React.useState(false);
  const [generating, setGenerating] = React.useState(false);
  const [addingToCart, setAddingToCart] = React.useState(false);

  // Built-in lightweight modal fallback state (ready for Prompt 4 upgrade)
  const [modelPickerOpen, setModelPickerOpen] = React.useState(false);
  const [editModalOpen, setEditModalOpen] = React.useState(false);
  const [savingEdit, setSavingEdit] = React.useState(false);
  const [editDraft, setEditDraft] = React.useState({
    name: '',
    heightCm: 165,
    weightKg: 58,
    chestCm: 90,
    waistCm: 72,
    hipsCm: 96,
    shoulderCm: 40,
  });

  const activeModel = React.useMemo(
    () => models.find((m) => m.id === activeModelId) || models[0] || null,
    [models, activeModelId]
  );

  // Sync studio models + quota cleanly once auth/guest user ID is initialized
  const refreshModels = React.useCallback(async () => {
    setLoadingModels(true);
    try {
      const res = await studioApi.listModels();
      setModels(res.models);
      setQuota(res.quota);

      setActiveModelId((prev) => {
        if (prev && res.models.some((m) => m.id === prev)) return prev;
        const preferredGender =
          user?.gender === 'Male' ? 'MALE' : user?.gender === 'Female' ? 'FEMALE' : null;
        const userCustomDefault = res.models.find(
          (m) => m.sourceType !== 'PRESET' && m.isDefault
        );
        const genderPresetDefault = preferredGender
          ? res.models.find((m) => m.category === preferredGender && m.isDefault)
          : null;
        return (
          userCustomDefault?.id ||
          genderPresetDefault?.id ||
          res.models.find((m) => m.isDefault)?.id ||
          res.models[0]?.id ||
          ''
        );
      });
    } catch (err) {
      pushToast({
        title: 'Failed to load studio models',
        description: err instanceof ApiError ? err.message : 'Ensure backend API is running.',
        variant: 'error',
      });
    } finally {
      setLoadingModels(false);
    }
  }, [pushToast, user?.gender]);

  React.useEffect(() => {
    if (!initialized) return;
    void refreshModels();
  }, [initialized, user?.id, refreshModels]);

  // Fetch Eras once on mount
  React.useEffect(() => {
    api
      .listEras()
      .then((res) => {
        setEras(res.eras);
        if (res.eras.length > 0 && !res.eras.some((e) => e.slug === selectedEraSlug)) {
          setSelectedEraSlug(res.eras[0].slug);
        }
      })
      .catch((err) => {
        console.error('Failed to load eras:', err);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load items when Era tab changes
  React.useEffect(() => {
    let cancelled = false;
    setLoadingItems(true);
    api
      .getEra(selectedEraSlug)
      .then((res) => {
        if (!cancelled) {
          setEraItems(res.items);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          pushToast({
            title: 'Could not load era clothing',
            description: err instanceof Error ? err.message : 'Error loading era items.',
            variant: 'error',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingItems(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedEraSlug, pushToast]);

  // Auto-seed starter outfit from cart or matching era items on initial load
  React.useEffect(() => {
    if (selectedGarments.length > 0 || eraItems.length === 0) return;

    const equippedCartItems = cart
      .filter((c) => c.isEquippedOnMannequin && c.clothingItem)
      .map((c) => c.clothingItem as ClothingItem);
    if (equippedCartItems.length > 0) {
      setSelectedGarments(equippedCartItems.slice(0, 6));
      return;
    }

    const preferredGender = activeModel?.category === 'MALE' ? 'Male' : 'Female';
    const topMatch =
      eraItems.find((i) => i.category === 'Top' && i.gender === preferredGender) ||
      eraItems.find((i) => i.category === 'Top');
    const bottomMatch =
      eraItems.find((i) => i.category === 'Bottom' && i.gender === preferredGender) ||
      eraItems.find((i) => i.category === 'Bottom');
    const starter = [topMatch, bottomMatch].filter((x): x is ClothingItem => Boolean(x));
    if (starter.length > 0) {
      setSelectedGarments(starter);
    }
  }, [eraItems, cart, activeModel?.category, selectedGarments.length]);

  const visibleEraItems = React.useMemo(() => {
    if (genderFilter === 'ALL' || !activeModel) return eraItems;
    const target = activeModel.category === 'MALE' ? 'Male' : 'Female';
    return eraItems.filter((item) => item.gender === target || item.gender === 'Unisex');
  }, [eraItems, genderFilter, activeModel]);

  function toggleGarmentSelection(item: ClothingItem) {
    setSelectedGarments((prev) => {
      const exists = prev.some((g) => g.id === item.id);
      if (exists) {
        return prev.filter((g) => g.id !== item.id);
      }
      // Replace conflicting piece in the same wearable category slot
      const withoutSameCategory = prev.filter((g) => g.category !== item.category);
      return [...withoutSameCategory, item].slice(0, 6);
    });
  }

  function handleAutoPickOutfit() {
    const preferredGender = activeModel?.category === 'MALE' ? 'Male' : 'Female';
    const slots: ClothingItem['category'][] = ['Top', 'Outerwear', 'Bottom', 'Shoes'];
    const picked: ClothingItem[] = [];
    for (const slot of slots) {
      const candidates = eraItems.filter((i) => i.category === slot);
      const match =
        candidates.find((c) => c.gender === preferredGender) ||
        candidates.find((c) => c.gender === 'Unisex') ||
        candidates[0];
      if (match) picked.push(match);
    }
    if (picked.length > 0) {
      setSelectedGarments(picked);
    }
  }

  function handleOpenModelChange() {
    if (onOpenModelSelector) {
      onOpenModelSelector();
      return;
    }
    setModelPickerOpen(true);
  }

  function handleOpenEdit() {
    if (!activeModel) return;
    if (onOpenEditMeasurements) {
      onOpenEditMeasurements(activeModel);
      return;
    }
    setEditDraft({
      name: activeModel.name,
      heightCm: activeModel.heightCm,
      weightKg: activeModel.weightKg,
      chestCm: activeModel.chestCm,
      waistCm: activeModel.waistCm,
      hipsCm: activeModel.hipsCm,
      shoulderCm: activeModel.shoulderCm,
    });
    setEditModalOpen(true);
  }

  async function handleSaveMeasurementEdits(e: React.FormEvent) {
    e.preventDefault();
    if (!activeModel || activeModel.sourceType === 'PRESET') return;
    setSavingEdit(true);
    try {
      const res = await studioApi.updateModel(activeModel.id, {
        name: editDraft.name,
        heightCm: Number(editDraft.heightCm),
        weightKg: Number(editDraft.weightKg),
        chestCm: Number(editDraft.chestCm),
        waistCm: Number(editDraft.waistCm),
        hipsCm: Number(editDraft.hipsCm),
        shoulderCm: Number(editDraft.shoulderCm),
      });
      setModels((prev) => prev.map((m) => (m.id === res.model.id ? res.model : m)));
      setEditModalOpen(false);
      pushToast({
        title: 'Measurements Updated',
        description: `${res.model.name} updated (${res.anatomy.computedBuild} / ${res.anatomy.computedBodyShape}).`,
      });
    } catch (err) {
      pushToast({
        title: 'Update failed',
        description: err instanceof ApiError ? err.message : 'Could not save measurements.',
        variant: 'error',
      });
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleRunTryOn(overrideScene?: TryOnScene) {
    if (!activeModel) {
      pushToast({ title: 'Select a model first', variant: 'error' });
      return;
    }
    if (selectedGarments.length === 0) {
      pushToast({
        title: 'Select at least 1 garment',
        description: 'Pick a top, bottom, or full look from the Era & Outfit Picker.',
        variant: 'error',
      });
      return;
    }

    const activeScene = overrideScene || selectedScene;
    setGenerating(true);

    try {
      const res = await studioApi.runTryOn({
        fashionModelId: activeModel.id,
        garmentIds: selectedGarments.map((g) => g.id),
        eraSlug: selectedGarments[0]?.eraSlug || selectedEraSlug,
        fitPreference,
        stylingOption,
        scene: activeScene,
      });

      let finalResult = res.tryOnResult;
      if (finalResult.status === 'PENDING' || finalResult.status === 'PROCESSING') {
        for (let attempt = 0; attempt < 30; attempt += 1) {
          await new Promise((r) => setTimeout(r, 1200));
          const poll = await studioApi.getTryOnStatus(finalResult.id);
          finalResult = poll.tryOnResult;
          if (finalResult.status === 'COMPLETED' || finalResult.status === 'FAILED') {
            break;
          }
        }
      }

      if (finalResult.status === 'FAILED') {
        throw new Error(finalResult.errorMessage || 'Try-on generation failed.');
      }

      setTryOnResult(finalResult);
      setIsCachedResult(res.cached);
      setQuota(res.quota);

      pushToast({
        title: res.cached ? 'Loaded cached look' : 'AI Try-On Ready!',
        description: res.cached
          ? 'Instant cache hit (0 try-on quota used).'
          : `Recommended Size ${finalResult.recommendedSize || 'M'} • Color Harmony ${
              finalResult.colorHarmonyScore ?? 90
            }/100`,
      });
    } catch (err) {
      pushToast({
        title: 'Try-On failed',
        description: err instanceof ApiError ? err.message : 'Unable to generate virtual try-on.',
        variant: 'error',
      });
    } finally {
      setGenerating(false);
    }
  }

  async function handleAddOutfitToCart(recommendedCartSize: ClothingSize) {
    if (selectedGarments.length === 0) return;
    setAddingToCart(true);
    try {
      await acquireStyle(
        selectedGarments.map((g) => g.id),
        recommendedCartSize
      );
    } finally {
      setAddingToCart(false);
    }
  }

  const selectedIds = new Set(selectedGarments.map((g) => g.id));

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Studio Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge variant="secondary" className="mb-2 gap-1">
            <Sparkles className="h-3 w-3 text-primary" />
            AI Model Studio &amp; Smart Fit Engine
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight">Fit Twin Studio</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Try generational outfits on diverse Indian preset models or your own Fit Twin—with
            instant XS–XXL sizing and skin-undertone color harmony insights.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/eras" className="gap-1.5">
              <History className="h-4 w-4 text-primary" />
              Era Catalog
            </Link>
          </Button>
          <Button asChild className="gap-1.5">
            <Link href="/cart">
              <ShoppingBag className="h-4 w-4" />
              Compare Prices ({cart.length})
            </Link>
          </Button>
        </div>
      </div>

      {/* Main 2-Column Workspace (Desktop: 40% Left Controls / 60% Right Canvas; Mobile: Canvas Top / Controls Bottom) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[2fr_3fr]">
        {/* LEFT COLUMN (40% desktop, bottom on mobile) */}
        <div className="order-2 space-y-5 lg:order-1">
          {/* 1. Active Model Card ("Who wears it?") */}
          <Card className="border-primary/20">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <UserCheck className="h-4 w-4 text-primary" />
                  Who wears it?
                </CardTitle>
                {activeModel && (
                  <Badge variant="secondary" className="text-[11px]">
                    {sourceBadgeLabel(activeModel.sourceType)}
                  </Badge>
                )}
              </div>
              <CardDescription>
                Choose a curated Indian fashion model or personalize your body measurements.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {loadingModels ? (
                <div className="h-24 animate-pulse rounded-xl border bg-muted/50" />
              ) : activeModel ? (
                <div className="flex items-center gap-3.5 rounded-xl border bg-muted/30 p-3">
                  <div className="relative h-24 w-[72px] shrink-0 overflow-hidden rounded-lg border bg-card">
                    {activeModel.baseImageUrl ? (
                      <Image
                        src={activeModel.baseImageUrl}
                        alt={activeModel.name}
                        fill
                        sizes="72px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                        Model
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-base font-bold text-foreground">
                        {activeModel.name}
                      </p>
                      <Badge variant="outline" className="text-[10px]">
                        {activeModel.category}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-medium text-foreground">
                        <Ruler className="h-3 w-3 text-primary" />
                        {Math.round(activeModel.heightCm)} cm ({formatFeetInches(activeModel.heightCm)})
                      </span>
                      <span>
                        Build: <strong className="text-foreground">{activeModel.computedBuild}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: undertoneDotColor(activeModel.undertone) }}
                        />
                        {activeModel.undertone} Undertone
                      </span>
                    </div>

                    <p className="text-[11px] text-muted-foreground">
                      C {activeModel.chestCm} • W {activeModel.waistCm} • H {activeModel.hipsCm} •
                      Sh {activeModel.shoulderCm} cm
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
                  No studio models found. Ensure backend database is seeded.
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleOpenModelChange}
                  className="gap-1.5"
                >
                  <Users className="h-3.5 w-3.5 text-primary" />
                  Change Model
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!activeModel}
                  onClick={handleOpenEdit}
                  className="gap-1.5"
                >
                  <Pencil className="h-3.5 w-3.5 text-primary" />
                  Edit Measurements
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* 2. Era & Outfit Picker */}
          <Card>
            <CardHeader className="space-y-3 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Shirt className="h-4 w-4 text-primary" />
                  Era &amp; Outfit Picker
                </CardTitle>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setGenderFilter((prev) => (prev === 'MATCH' ? 'ALL' : 'MATCH'))
                    }
                    className={cn(
                      'rounded-lg border px-2 py-1 text-[11px] font-semibold transition',
                      genderFilter === 'MATCH'
                        ? 'border-primary/40 bg-primary/10 text-primary'
                        : 'bg-card text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {genderFilter === 'MATCH'
                      ? `${activeModel?.category === 'MALE' ? 'Menswear' : 'Womenswear'} Match`
                      : 'All Genders'}
                  </button>
                  <button
                    type="button"
                    onClick={handleAutoPickOutfit}
                    className="rounded-lg border bg-secondary px-2 py-1 text-[11px] font-semibold text-secondary-foreground hover:bg-secondary/80"
                  >
                    Auto Full Look
                  </button>
                </div>
              </div>

              {eras.length > 0 && (
                <Tabs
                  value={selectedEraSlug}
                  onValueChange={setSelectedEraSlug}
                  className="w-full"
                  items={eras.map((e) => ({
                    value: e.slug,
                    label: e.decadeLabel,
                  }))}
                />
              )}
            </CardHeader>

            <CardContent className="space-y-3">
              {loadingItems ? (
                <div className="grid grid-cols-2 gap-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-20 animate-pulse rounded-xl border bg-muted/40" />
                  ))}
                </div>
              ) : visibleEraItems.length === 0 ? (
                <p className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
                  No matching items in this era filter. Switch to &ldquo;All Genders&rdquo; above.
                </p>
              ) : (
                <div className="grid max-h-[260px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {visibleEraItems.map((item) => {
                    const selected = selectedIds.has(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleGarmentSelection(item)}
                        className={cn(
                          'flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition',
                          selected
                            ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                            : 'bg-card hover:border-primary/40'
                        )}
                      >
                        <div
                          className="h-10 w-10 shrink-0 rounded-lg border border-black/10 shadow-sm"
                          style={{
                            background: `linear-gradient(135deg, ${item.colorHex} 0%, ${
                              item.secondaryColorHex || item.colorHex
                            } 100%)`,
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-foreground">{item.name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {item.category} • {item.gender}
                          </p>
                        </div>
                        {selected && (
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Selected Garment Stack Chips */}
              <div className="border-t pt-3">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-muted-foreground">
                    Selected Outfit ({selectedGarments.length}/6 slots)
                  </span>
                  {selectedGarments.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedGarments([])}
                      className="text-[11px] font-medium text-muted-foreground hover:text-destructive"
                    >
                      Clear all
                    </button>
                  )}
                </div>
                {selectedGarments.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Click any clothing items above to assemble your outfit.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedGarments.map((item) => (
                      <span
                        key={item.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-black/15"
                          style={{ backgroundColor: item.colorHex }}
                        />
                        <span className="max-w-[140px] truncate">{item.name}</span>
                        <button
                          type="button"
                          onClick={() => toggleGarmentSelection(item)}
                          className="text-muted-foreground hover:text-destructive"
                          aria-label={`Remove ${item.name}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* 3. Fit & Styling Dials + Primary CTA */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Wand2 className="h-4 w-4 text-primary" />
                Fit &amp; Styling Dials
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Silhouette Fit
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  {FIT_OPTIONS.map((opt) => {
                    const active = fitPreference === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFitPreference(opt.value)}
                        className={cn(
                          'rounded-xl border px-3 py-2 text-xs font-bold transition',
                          active
                            ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                            : 'bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Styling Detail
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  {STYLING_OPTIONS.map((opt) => {
                    const active = stylingOption === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setStylingOption(opt.value)}
                        className={cn(
                          'rounded-xl border px-3 py-2 text-xs font-semibold transition',
                          active
                            ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary'
                            : 'bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Try-On Quota Indicator */}
              {quota && (
                <div className="flex items-center justify-between rounded-xl border bg-muted/40 px-3.5 py-2 text-xs">
                  <span className="font-medium text-muted-foreground">
                    Custom/Upload Studio Quota
                  </span>
                  <span className="font-bold text-foreground">
                    {quota.tryOnsUsed} / {quota.tryOnsLimit} used
                    {activeModel?.sourceType === 'PRESET' ? ' (Presets Free)' : ''}
                  </span>
                </div>
              )}

              <Button
                type="button"
                size="lg"
                disabled={!activeModel || selectedGarments.length === 0 || generating}
                onClick={() => void handleRunTryOn()}
                className="w-full gap-2 text-sm font-bold shadow-md"
              >
                <Sparkles className="h-4 w-4" />
                {generating ? 'Rendering Outfit...' : '✨ Try On Outfit'}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN (60% desktop, top on mobile) */}
        <div className="order-1 lg:order-2">
          <TryOnCanvas
            activeModel={activeModel}
            selectedScene={selectedScene}
            onSceneChange={setSelectedScene}
            tryOnResult={tryOnResult}
            cached={isCachedResult}
            generating={generating}
            selectedGarments={selectedGarments}
            addingToCart={addingToCart}
            onAddToCart={(size) => void handleAddOutfitToCart(size)}
            onReRenderForScene={() => void handleRunTryOn(selectedScene)}
          />
        </div>
      </div>

      {/* Built-In Model Selector Modal (Hooked cleanly for Prompt 4 expansion) */}
      <Dialog open={modelPickerOpen} onOpenChange={setModelPickerOpen}>
        <DialogHeader>
          <DialogTitle>Select Studio Model</DialogTitle>
          <DialogDescription>
            Choose from 8 curated Indian preset models across builds &amp; undertones, or your saved
            Fit Twins.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] space-y-2.5 overflow-y-auto pr-1">
          {models.map((m) => {
            const isSelected = m.id === activeModel?.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setActiveModelId(m.id);
                  setTryOnResult(null);
                  setModelPickerOpen(false);
                }}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition',
                  isSelected
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/40'
                    : 'bg-card hover:border-primary/40'
                )}
              >
                <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-lg border bg-muted">
                  {m.baseImageUrl && (
                    <Image
                      src={m.baseImageUrl}
                      alt={m.name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-bold text-foreground">{m.name}</p>
                    <Badge variant="outline" className="text-[10px]">
                      {m.category}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {Math.round(m.heightCm)} cm ({formatFeetInches(m.heightCm)}) •{' '}
                    {m.computedBuild} • {m.undertone}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">{m.skinTone}</p>
                </div>
                {isSelected && <Check className="h-4 w-4 shrink-0 text-primary" />}
              </button>
            );
          })}
        </div>
      </Dialog>

      {/* Built-In Quick Measurements Editor Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogHeader>
          <DialogTitle>Edit Model Measurements</DialogTitle>
          <DialogDescription>
            {activeModel?.sourceType === 'PRESET'
              ? 'Preset models have fixed canonical proportions. Switch to or create a custom model to save measurement edits.'
              : 'Adjust measurements to recompute build, body shape, and XS–XXL garment fit predictions.'}
          </DialogDescription>
        </DialogHeader>

        {activeModel?.sourceType === 'PRESET' ? (
          <div className="space-y-4">
            <div className="rounded-xl border bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground">
              <strong className="text-foreground">{activeModel.name}</strong> is a curated{' '}
              <strong>PRESET</strong> ({Math.round(activeModel.heightCm)}cm,{' '}
              {activeModel.computedBuild}, {activeModel.computedBodyShape}). You can try any outfit
              on presets unlimited times, or create your own custom AI / uploaded Fit Twin in the
              next update.
            </div>
            <div className="flex justify-end">
              <Button type="button" onClick={() => setEditModalOpen(false)}>
                Got it
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveMeasurementEdits} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="studio-edit-name">Model Name</Label>
              <Input
                id="studio-edit-name"
                value={editDraft.name}
                onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ['heightCm', 'Height (cm)'],
                  ['weightKg', 'Weight (kg)'],
                  ['chestCm', 'Chest (cm)'],
                  ['waistCm', 'Waist (cm)'],
                  ['hipsCm', 'Hips (cm)'],
                  ['shoulderCm', 'Shoulder (cm)'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <Label htmlFor={`edit-${key}`}>{label}</Label>
                  <Input
                    id={`edit-${key}`}
                    type="number"
                    step="0.5"
                    value={editDraft[key]}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, [key]: Number(e.target.value) }))
                    }
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingEdit}>
                {savingEdit ? 'Saving...' : 'Save Measurements'}
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
