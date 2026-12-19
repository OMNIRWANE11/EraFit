'use client';

import * as React from 'react';
import Image from 'next/image';
import { Check, Sparkles, X } from 'lucide-react';
import { BuildModelWizard } from '@/components/studio/BuildModelWizard';
import {
  EraFaceOffModal,
  FaceOffLookEntry,
  toCartSize,
} from '@/components/studio/EraFaceOffModal';
import { ModelSelectorModal } from '@/components/studio/ModelSelectorModal';
import { TryOnCanvas } from '@/components/studio/TryOnCanvas';
import { UploadModelModal } from '@/components/studio/UploadModelModal';
import { Button } from '@/components/ui/button';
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
  { value: 'SLEEVES_ROLLED', label: 'Rolled' },
];

function formatTitleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

function formatSourceLabel(sourceType: FashionModel['sourceType']): string {
  switch (sourceType) {
    case 'PRESET':
      return 'Preset';
    case 'CUSTOM_AI':
      return 'Fit Twin';
    case 'UPLOADED':
      return 'Private Photo';
  }
}

function pickOutfitForModel(items: ClothingItem[], category: FashionModel['category']): ClothingItem[] {
  const preferredGender = category === 'MALE' ? 'Male' : 'Female';
  const slots: ClothingItem['category'][] = ['Top', 'Outerwear', 'Bottom', 'Shoes'];
  const picked: ClothingItem[] = [];
  for (const slot of slots) {
    const candidates = items.filter((i) => i.category === slot);
    const match =
      candidates.find((c) => c.gender === preferredGender) ||
      candidates.find((c) => c.gender === 'Unisex') ||
      candidates[0];
    if (match) picked.push(match);
  }
  return picked;
}

export function StudioWorkspace() {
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

  // Studio Modal Controls
  const [selectorOpen, setSelectorOpen] = React.useState(false);
  const [wizardOpen, setWizardOpen] = React.useState(false);
  const [wizardMode, setWizardMode] = React.useState<'create' | 'edit'>('create');
  const [uploadOpen, setUploadOpen] = React.useState(false);
  const [faceOffOpen, setFaceOffOpen] = React.useState(false);

  // Session look history for EraFaceOffModal side-by-side comparison
  const [lookHistory, setLookHistory] = React.useState<FaceOffLookEntry[]>([]);
  const [generatingComparison, setGeneratingComparison] = React.useState(false);

  const activeModel = React.useMemo(
    () => models.find((m) => m.id === activeModelId) || models[0] || null,
    [models, activeModelId]
  );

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
      const withoutSameCategory = prev.filter((g) => g.category !== item.category);
      return [...withoutSameCategory, item].slice(0, 6);
    });
  }

  function handleAutoPickOutfit() {
    if (!activeModel) return;
    const picked = pickOutfitForModel(eraItems, activeModel.category);
    if (picked.length > 0) {
      setSelectedGarments(picked);
    }
  }

  function resolveEraName(slug: string): string {
    return eras.find((e) => e.slug === slug)?.name || slug.toUpperCase();
  }

  async function pollTryOnIfPending(initial: TryOnResult): Promise<TryOnResult> {
    let finalResult = initial;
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
    return finalResult;
  }

  async function handleRunTryOn(overrideScene?: TryOnScene) {
    if (!activeModel) {
      pushToast({ title: 'Select a model first', variant: 'error' });
      return;
    }
    if (selectedGarments.length === 0) {
      pushToast({
        title: 'Select at least 1 garment',
        description: 'Choose garments from the Era & Wardrobe panel.',
        variant: 'error',
      });
      return;
    }

    const activeScene = overrideScene || selectedScene;
    const eraSlug = selectedGarments[0]?.eraSlug || selectedEraSlug;
    setGenerating(true);

    try {
      const res = await studioApi.runTryOn({
        fashionModelId: activeModel.id,
        garmentIds: selectedGarments.map((g) => g.id),
        eraSlug,
        fitPreference,
        stylingOption,
        scene: activeScene,
      });

      const finalResult = await pollTryOnIfPending(res.tryOnResult);

      setTryOnResult(finalResult);
      setIsCachedResult(res.cached);
      setQuota(res.quota);

      const newEntry: FaceOffLookEntry = {
        id: finalResult.id,
        result: finalResult,
        garments: [...selectedGarments],
        eraName: resolveEraName(finalResult.eraSlug),
      };
      setLookHistory((prev) =>
        [newEntry, ...prev.filter((l) => l.id !== finalResult.id)].slice(0, 10)
      );

      pushToast({
        title: res.cached ? 'Loaded cached look' : 'AI Try-On Ready',
        description: res.cached
          ? 'Instant cache hit (0 try-on quota used).'
          : `Recommended Size ${finalResult.recommendedSize || 'M'} \u2022 Color Harmony ${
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

  async function handleGenerateComparisonLook(eraSlug: string) {
    if (!activeModel) return;
    setGeneratingComparison(true);
    try {
      const { era, items } = await api.getEra(eraSlug);
      const picked = pickOutfitForModel(items, activeModel.category);
      if (picked.length === 0) {
        throw new Error(`No garments available in ${era.name}.`);
      }

      const res = await studioApi.runTryOn({
        fashionModelId: activeModel.id,
        garmentIds: picked.map((g) => g.id),
        eraSlug: era.slug,
        fitPreference,
        stylingOption,
        scene: selectedScene,
      });

      const finalResult = await pollTryOnIfPending(res.tryOnResult);
      setQuota(res.quota);

      const challenger: FaceOffLookEntry = {
        id: finalResult.id,
        result: finalResult,
        garments: picked,
        eraName: era.name,
      };
      setLookHistory((prev) =>
        [challenger, ...prev.filter((l) => l.id !== finalResult.id)].slice(0, 10)
      );

      pushToast({
        title: `${era.decadeLabel} Look Ready`,
        description: 'Compare side-by-side and export your WhatsApp poll card.',
      });
    } catch (err) {
      pushToast({
        title: 'Comparison render failed',
        description: err instanceof Error ? err.message : 'Could not generate challenger look.',
        variant: 'error',
      });
    } finally {
      setGeneratingComparison(false);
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

  function handleSelectModel(model: FashionModel) {
    if (model.id !== activeModel?.id) {
      setActiveModelId(model.id);
      setTryOnResult(null);
      setLookHistory([]);
    }
  }

  function handleModelCreated(model: FashionModel, nextQuota: UserStudioQuota) {
    setModels((prev) => [model, ...prev.filter((m) => m.id !== model.id)]);
    setQuota(nextQuota);
    setActiveModelId(model.id);
    setTryOnResult(null);
    setLookHistory([]);
  }

  function handleModelUpdated(updated: FashionModel) {
    setModels((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  }

  function handleModelDeleted(deletedId: string) {
    setModels((prev) => {
      const remaining = prev.filter((m) => m.id !== deletedId);
      if (activeModelId === deletedId) {
        const nextActive = remaining.find((m) => m.isDefault) || remaining[0];
        setActiveModelId(nextActive?.id || '');
        setTryOnResult(null);
        setLookHistory([]);
      }
      return remaining;
    });
  }

  const selectedIds = new Set(selectedGarments.map((g) => g.id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Split Studio Layout: 42% Calm Left Rail / 58% Sticky Right Runway Stage */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[42fr_58fr] lg:gap-10">
        {/* LEFT STUDIO RAIL */}
        <aside className="order-2 divide-y divide-white/[0.08] rounded-md border border-white/[0.08] bg-[#111115] p-5 sm:p-6 lg:order-1">
          {/* 01 / MODEL */}
          <section className="space-y-4 pb-6">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D8B979]">
                01 / Model
              </span>
              {activeModel && (
                <span className="text-[11px] font-medium text-[#9A958C]">
                  {formatSourceLabel(activeModel.sourceType)}
                </span>
              )}
            </div>

            {loadingModels ? (
              <div className="h-20 animate-pulse rounded-md border border-white/[0.08] bg-[#18181E]" />
            ) : activeModel ? (
              <div className="flex items-center justify-between gap-3.5 rounded-md border border-white/[0.08] bg-[#18181E] p-3.5 transition-colors hover:border-[#D8B979]/35">
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="relative h-[74px] w-[56px] shrink-0 overflow-hidden rounded-sm border border-white/[0.1] bg-[#0E0E12]">
                    {activeModel.baseImageUrl ? (
                      <Image
                        src={activeModel.baseImageUrl}
                        alt={activeModel.name}
                        fill
                        sizes="56px"
                        className="object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[10px] text-[#9A958C]">
                        Model
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <h2 className="truncate font-serif text-xl font-semibold leading-tight text-[#F5F1E8]">
                      {activeModel.name}
                    </h2>
                    <p className="mt-1 text-xs text-[#9A958C]">
                      {Math.round(activeModel.heightCm)} cm &bull;{' '}
                      {formatTitleCase(activeModel.computedBuild)} &bull;{' '}
                      {formatTitleCase(activeModel.undertone)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectorOpen(true)}
                    className="rounded-md border border-white/[0.12] bg-[#111115] px-3 py-1.5 text-xs font-medium text-[#F5F1E8] transition-colors hover:border-[#D8B979]/50"
                  >
                    Change Model
                  </button>
                  <button
                    type="button"
                    disabled={!activeModel}
                    onClick={() => {
                      setWizardMode('edit');
                      setWizardOpen(true);
                    }}
                    className="text-[11px] font-medium text-[#9A958C] underline-offset-4 transition-colors hover:text-[#D8B979] hover:underline disabled:opacity-40"
                  >
                    Measurements
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-md border border-dashed border-white/[0.12] bg-[#18181E] p-4 text-center text-xs text-[#9A958C]">
                No studio models found. Ensure backend database is seeded.
              </div>
            )}
          </section>

          {/* 02 / ERA & WARDROBE */}
          <section className="space-y-4 py-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D8B979]">
                02 / Era &amp; Wardrobe
              </span>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setGenderFilter((prev) => (prev === 'MATCH' ? 'ALL' : 'MATCH'))
                  }
                  className={cn(
                    'underline-offset-4 transition-colors hover:underline',
                    genderFilter === 'MATCH'
                      ? 'font-medium text-[#F5F1E8]'
                      : 'text-[#9A958C] hover:text-[#F5F1E8]'
                  )}
                >
                  {genderFilter === 'MATCH'
                    ? `${activeModel?.category === 'MALE' ? 'Menswear' : 'Womenswear'}`
                    : 'All Genders'}
                </button>
                <span className="text-white/15">/</span>
                <button
                  type="button"
                  onClick={handleAutoPickOutfit}
                  className="font-medium text-[#D8B979] underline-offset-4 transition-colors hover:text-[#E8CFA0] hover:underline"
                >
                  Auto Full Look
                </button>
                {selectedGarments.length > 0 && (
                  <>
                    <span className="text-white/15">/</span>
                    <button
                      type="button"
                      onClick={() => setSelectedGarments([])}
                      className="text-[#9A958C] underline-offset-4 transition-colors hover:text-rose-400 hover:underline"
                    >
                      Clear
                    </button>
                  </>
                )}
              </div>
            </div>

            {eras.length > 0 && (
              <Tabs
                value={selectedEraSlug}
                onValueChange={setSelectedEraSlug}
                className="w-full gap-x-4"
                items={eras.map((e) => ({
                  value: e.slug,
                  label: e.decadeLabel,
                }))}
              />
            )}

            {loadingItems ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-16 animate-pulse rounded-md border border-white/[0.08] bg-[#18181E]"
                  />
                ))}
              </div>
            ) : visibleEraItems.length === 0 ? (
              <p className="rounded-md border border-dashed border-white/[0.12] bg-[#18181E] p-5 text-center text-xs text-[#9A958C]">
                No matching pieces in this era filter. Switch to{' '}
                <button
                  type="button"
                  onClick={() => setGenderFilter('ALL')}
                  className="font-medium text-[#D8B979] underline underline-offset-4"
                >
                  All Genders
                </button>
                .
              </p>
            ) : (
              <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
                {visibleEraItems.map((item) => {
                  const selected = selectedIds.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleGarmentSelection(item)}
                      className={cn(
                        'flex w-full items-center gap-3.5 rounded-md border px-3.5 py-3 text-left transition-colors',
                        selected
                          ? 'border-[#D8B979] bg-[#1F1D18]'
                          : 'border-white/[0.08] bg-[#18181E] hover:border-[#D8B979]/35'
                      )}
                    >
                      <div
                        className="h-9 w-9 shrink-0 rounded-sm border border-white/15"
                        style={{
                          background: `linear-gradient(135deg, ${item.colorHex} 0%, ${
                            item.secondaryColorHex || item.colorHex
                          } 100%)`,
                        }}
                      />

                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium leading-snug text-[#F5F1E8]">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#9A958C]">
                          {item.category} &bull; {item.fabric} &bull; {item.gender}
                        </p>
                      </div>

                      <span
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                          selected
                            ? 'border-[#D8B979] bg-[#D8B979] text-[#0A0A0C]'
                            : 'border-white/20 bg-transparent text-transparent'
                        )}
                      >
                        <Check className="h-3 w-3" />
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Quiet Active Garments Strip */}
            {selectedGarments.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="mr-1 text-[11px] font-medium text-[#9A958C]">
                  Active ({selectedGarments.length}/6):
                </span>
                {selectedGarments.map((item) => (
                  <span
                    key={item.id}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-white/[0.1] bg-[#18181E] px-2 py-0.5 text-[11px] text-[#F5F1E8]"
                  >
                    <span
                      className="h-2 w-2 rounded-full border border-white/25"
                      style={{ backgroundColor: item.colorHex }}
                    />
                    <span>{item.name}</span>
                    <button
                      type="button"
                      onClick={() => toggleGarmentSelection(item)}
                      className="text-[#9A958C] transition-colors hover:text-[#F5F1E8]"
                      aria-label={`Remove ${item.name}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* 03 / FIT & STYLING */}
          <section className="space-y-5 pt-6">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#D8B979]">
                03 / Fit &amp; Styling
              </span>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#9A958C]">Silhouette Fit</span>
                <div className="grid grid-cols-3 rounded-md border border-white/[0.08] bg-[#18181E] p-0.5">
                  {FIT_OPTIONS.map((opt) => {
                    const active = fitPreference === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFitPreference(opt.value)}
                        className={cn(
                          'rounded-[4px] py-2 text-xs font-medium tracking-wide transition-colors',
                          active
                            ? 'bg-[#D8B979] font-semibold text-[#0A0A0C]'
                            : 'text-[#9A958C] hover:text-[#F5F1E8]'
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#9A958C]">Styling Detail</span>
                <div className="grid grid-cols-4 rounded-md border border-white/[0.08] bg-[#18181E] p-0.5">
                  {STYLING_OPTIONS.map((opt) => {
                    const active = stylingOption === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setStylingOption(opt.value)}
                        className={cn(
                          'rounded-[4px] py-2 text-xs font-medium tracking-wide transition-colors',
                          active
                            ? 'bg-[#D8B979] font-semibold text-[#0A0A0C]'
                            : 'text-[#9A958C] hover:text-[#F5F1E8]'
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <Button
                type="button"
                size="lg"
                disabled={!activeModel || selectedGarments.length === 0 || generating}
                onClick={() => void handleRunTryOn()}
                className="h-12 w-full gap-2 bg-[#D8B979] text-sm font-semibold text-[#0A0A0C] hover:bg-[#E8CFA0]"
              >
                <Sparkles className="h-4 w-4" />
                {generating ? 'Tailoring Outfit...' : 'Try On Outfit'}
              </Button>

              {quota && (
                <p className="text-center text-[11px] tracking-wide text-[#9A958C]">
                  {quota.tryOnsUsed} / {quota.tryOnsLimit} custom studio renders used
                  {activeModel?.sourceType === 'PRESET' ? ' \u2022 Preset models complimentary' : ''}
                </p>
              )}
            </div>
          </section>
        </aside>

        {/* RIGHT STICKY RUNWAY STAGE */}
        <div className="order-1 lg:sticky lg:top-20 lg:order-2">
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
            onOpenCompareLook={() => setFaceOffOpen(true)}
          />
        </div>
      </div>

      {/* 1. Model Selector Modal */}
      <ModelSelectorModal
        open={selectorOpen}
        onOpenChange={setSelectorOpen}
        models={models}
        activeModelId={activeModel?.id || ''}
        quota={quota}
        onSelectModel={handleSelectModel}
        onModelDeleted={handleModelDeleted}
        onOpenBuildWizard={() => {
          setWizardMode('create');
          setWizardOpen(true);
        }}
        onOpenUploadModal={() => setUploadOpen(true)}
      />

      {/* 2. 2-Step Custom AI Model Creator + Edit Measurements Wizard */}
      <BuildModelWizard
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        mode={wizardMode}
        editModel={wizardMode === 'edit' ? activeModel : null}
        quota={quota}
        onCreated={handleModelCreated}
        onUpdated={handleModelUpdated}
      />

      {/* 3. Privacy-First Private Photo Uploader */}
      <UploadModelModal
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onUploaded={handleModelCreated}
      />

      {/* 4. Side-by-Side Era Face-Off Comparison & WhatsApp Poll Export */}
      <EraFaceOffModal
        open={faceOffOpen}
        onOpenChange={setFaceOffOpen}
        activeModel={activeModel}
        eras={eras}
        looks={lookHistory}
        generatingComparison={generatingComparison}
        onGenerateSecondLook={handleGenerateComparisonLook}
        onAddToCart={async (garmentIds, recommendedSize) => {
          await acquireStyle(garmentIds, toCartSize(recommendedSize));
        }}
      />
    </div>
  );
}
