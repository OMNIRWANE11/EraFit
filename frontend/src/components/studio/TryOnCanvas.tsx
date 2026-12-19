'use client';

import * as React from 'react';
import Image from 'next/image';
import { Columns2, RefreshCw, ShoppingBag, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  FashionModel,
  FitEaseLabel,
  TryOnResult,
  TryOnScene,
} from '@/lib/studioApi';
import { cn } from '@/lib/utils';
import { ClothingItem, ClothingSize } from '@/types/erafit';

const SCENE_OPTIONS: Array<{
  value: TryOnScene;
  label: string;
  ambientHint: string;
  cssFilter: string;
  overlayGradient: string;
}> = [
  {
    value: 'STUDIO',
    label: 'Studio',
    ambientHint: 'Soft obsidian studio softbox',
    cssFilter: 'brightness(1.02) contrast(1.04) saturate(1.02)',
    overlayGradient: 'radial-gradient(circle at 50% 15%, rgba(216,185,121,0.08), transparent 60%)',
  },
  {
    value: 'COLLEGE_DAYLIGHT',
    label: 'College Daylight',
    ambientHint: 'Crisp campus morning sun',
    cssFilter: 'brightness(1.07) contrast(1.02) saturate(1.1) sepia(0.05)',
    overlayGradient: 'radial-gradient(circle at 82% 14%, rgba(253,224,71,0.16), transparent 52%)',
  },
  {
    value: 'CORPORATE_OFFICE',
    label: 'Corporate Office',
    ambientHint: 'Clean indoor glass lighting',
    cssFilter: 'brightness(1.01) contrast(1.06) saturate(0.94) hue-rotate(-3deg)',
    overlayGradient: 'radial-gradient(circle at 50% 10%, rgba(186,230,253,0.14), transparent 56%)',
  },
  {
    value: 'EVENING_DATE',
    label: 'Evening Date',
    ambientHint: 'Warm golden-hour amber',
    cssFilter: 'brightness(0.98) contrast(1.08) saturate(1.12) sepia(0.12)',
    overlayGradient: 'radial-gradient(circle at 22% 20%, rgba(216,185,121,0.2), transparent 55%)',
  },
  {
    value: 'FESTIVE_LIGHTS',
    label: 'Festive Lights',
    ambientHint: 'Rich celebratory glow',
    cssFilter: 'brightness(1.04) contrast(1.07) saturate(1.18) sepia(0.09)',
    overlayGradient:
      'radial-gradient(circle at 20% 18%, rgba(250,204,21,0.18), transparent 44%), radial-gradient(circle at 85% 28%, rgba(216,185,121,0.2), transparent 45%)',
  },
];

const GENERATION_STEPS = [
  'Analyzing measurements',
  'Draping outfit',
  'Matching scene lighting',
  'Finalizing look',
];

const VALID_CART_SIZES: ClothingSize[] = ['S', 'M', 'L', 'XL', 'XXL'];

function mapToCartSize(recommended?: string | null): ClothingSize {
  if (!recommended) return 'M';
  if (recommended === 'XS') return 'S';
  return VALID_CART_SIZES.includes(recommended as ClothingSize)
    ? (recommended as ClothingSize)
    : 'M';
}

function easeToneClass(label: FitEaseLabel): string {
  switch (label) {
    case 'Exact':
      return 'text-emerald-300';
    case 'Comfortable':
      return 'text-[#F5F1E8]';
    case 'Relaxed':
      return 'text-[#9A958C]';
    case 'Snug':
      return 'text-[#D8B979]';
    default:
      return 'text-[#F5F1E8]';
  }
}

interface TryOnCanvasProps {
  activeModel: FashionModel | null;
  selectedScene: TryOnScene;
  onSceneChange: (scene: TryOnScene) => void;
  tryOnResult: TryOnResult | null;
  cached: boolean;
  generating: boolean;
  selectedGarments: ClothingItem[];
  addingToCart: boolean;
  onAddToCart: (size: ClothingSize) => void;
  onReRenderForScene?: () => void;
  onOpenCompareLook?: () => void;
}

export function TryOnCanvas({
  activeModel,
  selectedScene,
  onSceneChange,
  tryOnResult,
  cached,
  generating,
  selectedGarments,
  addingToCart,
  onAddToCart,
  onReRenderForScene,
  onOpenCompareLook,
}: TryOnCanvasProps) {
  const [compareMode, setCompareMode] = React.useState(false);
  const [activeStepIndex, setActiveStepIndex] = React.useState(0);

  React.useEffect(() => {
    if (!generating) {
      setActiveStepIndex(0);
      return;
    }

    setActiveStepIndex(0);
    const interval = window.setInterval(() => {
      setActiveStepIndex((prev) =>
        prev < GENERATION_STEPS.length - 1 ? prev + 1 : prev
      );
    }, 380);

    return () => window.clearInterval(interval);
  }, [generating]);

  const hasRenderedTryOn = Boolean(tryOnResult?.resultImageUrl);
  const sceneMeta =
    SCENE_OPTIONS.find((s) => s.value === selectedScene) || SCENE_OPTIONS[0];
  const recommendedSize = tryOnResult?.recommendedSize || 'M';
  const cartSize = mapToCartSize(recommendedSize);
  const fitBreakdown = tryOnResult?.fitBreakdownJson;
  const sceneOutOfSync =
    Boolean(tryOnResult) &&
    tryOnResult?.scene !== selectedScene &&
    !generating;

  const displayImageUrl = tryOnResult?.resultImageUrl || activeModel?.baseImageUrl || '';
  const applySceneGrade = Boolean(tryOnResult);

  return (
    <div className="space-y-5">
      {/* Gallery-Framed 3:4 Portrait Container */}
      <div className="relative overflow-hidden rounded-md border border-[#D8B979]/20 bg-[#0E0E12] p-2.5 sm:p-4">
        {compareMode && hasRenderedTryOn && activeModel?.baseImageUrl ? (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            <div className="space-y-2">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[2px] bg-[#16161C]">
                <Image
                  src={activeModel.baseImageUrl}
                  alt={activeModel.name}
                  fill
                  sizes="(max-width: 768px) 48vw, 26vw"
                  className="object-cover object-top"
                />
              </div>
              <p className="text-center text-[11px] uppercase tracking-[0.18em] text-[#9A958C]">
                Original
              </p>
            </div>

            <div className="space-y-2">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[2px] bg-[#16161C]">
                <Image
                  src={displayImageUrl}
                  alt={`${activeModel.name} Styled Outfit`}
                  fill
                  sizes="(max-width: 768px) 48vw, 26vw"
                  className="object-cover object-top transition-all duration-300"
                  style={{ filter: sceneMeta.cssFilter }}
                />
                <div
                  className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                  style={{ background: sceneMeta.overlayGradient }}
                />
              </div>
              <p className="text-center text-[11px] uppercase tracking-[0.18em] text-[#D8B979]">
                Styled &bull; {recommendedSize}
              </p>
            </div>
          </div>
        ) : (
          <div className="relative mx-auto aspect-[3/4] max-h-[600px] w-full overflow-hidden rounded-[2px] bg-[#16161C]">
            {displayImageUrl ? (
              <>
                <Image
                  src={displayImageUrl}
                  alt={
                    tryOnResult
                      ? `${activeModel?.name || 'Model'} outfit try-on preview`
                      : activeModel?.name || 'Fashion model portrait'
                  }
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 56vw"
                  className="object-cover object-top transition-all duration-300"
                  style={applySceneGrade ? { filter: sceneMeta.cssFilter } : undefined}
                />
                {applySceneGrade && (
                  <div
                    className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                    style={{ background: sceneMeta.overlayGradient }}
                  />
                )}
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                <Sparkles className="mb-3 h-7 w-7 text-[#D8B979]" />
                <p className="font-serif text-2xl text-[#F5F1E8]">Noir Atelier Runway</p>
                <p className="mt-1 text-xs text-[#9A958C]">Select a model to preview outfits</p>
              </div>
            )}
          </div>
        )}

        {/* ONLY a minimal frosted-glass Before / After toggle in top-right corner */}
        {hasRenderedTryOn && activeModel?.baseImageUrl && !generating && (
          <button
            type="button"
            onClick={() => setCompareMode((prev) => !prev)}
            className="absolute right-5 top-5 z-10 rounded-full border border-white/15 bg-[#09090B]/65 px-3 py-1 text-[11px] font-medium tracking-wide text-[#F5F1E8] backdrop-blur-md transition-colors hover:border-[#D8B979]/50 hover:bg-[#09090B]/85 sm:right-6 sm:top-6"
          >
            {compareMode ? 'Full Look' : 'Before / After'}
          </button>
        )}

        {/* Luxury Dark-Frosted Loading Veil During AI Generation */}
        {generating && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center overflow-hidden bg-[#09090B]/85 p-6 backdrop-blur-md">
            <div
              aria-hidden="true"
              className="animate-atelier-shimmer pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-[#D8B979]/20 to-transparent"
            />
            <div className="relative w-full max-w-xs space-y-5 text-center">
              <div className="space-y-1">
                <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-[#D8B979]">
                  Noir Atelier Fitting
                </p>
                <h3 className="font-serif text-2xl font-semibold text-[#F5F1E8]">
                  Tailoring {selectedGarments.length} Piece{selectedGarments.length === 1 ? '' : 's'}
                </h3>
                <p className="text-xs text-[#9A958C]">
                  Rendering onto {activeModel?.name || 'model'}
                </p>
              </div>

              <ol className="space-y-2 border-t border-white/[0.08] pt-4 text-left">
                {GENERATION_STEPS.map((label, idx) => {
                  const done = idx < activeStepIndex;
                  const current = idx === activeStepIndex;
                  return (
                    <li
                      key={label}
                      className={cn(
                        'flex items-center justify-between py-1 text-xs transition-colors',
                        done
                          ? 'text-emerald-300'
                          : current
                          ? 'font-medium text-[#F5F1E8]'
                          : 'text-[#9A958C]/60'
                      )}
                    >
                      <span>{label}</span>
                      <span
                        className={cn(
                          'h-1.5 w-1.5 rounded-full',
                          done
                            ? 'bg-emerald-400'
                            : current
                            ? 'animate-pulse bg-[#D8B979]'
                            : 'bg-white/15'
                        )}
                      />
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        )}
      </div>

      {/* Minimal Scene Backdrop Selector Cleanly Below Frame */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#D8B979]">
            Scene Backdrop
          </span>
          <div className="flex items-center gap-3 text-[11px] text-[#9A958C]">
            <span>{sceneMeta.ambientHint}</span>
            {tryOnResult && (
              <span className="font-medium text-[#D8B979]">
                {cached ? 'Cached (0 Quota)' : 'Look Styled'}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SCENE_OPTIONS.map((opt) => {
            const active = selectedScene === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={generating}
                onClick={() => onSceneChange(opt.value)}
                className={cn(
                  'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
                  active
                    ? 'border-[#D8B979] bg-[#D8B979] font-semibold text-[#0A0A0C]'
                    : 'border-white/[0.08] bg-[#18181E] text-[#9A958C] hover:border-[#D8B979]/35 hover:text-[#F5F1E8]'
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {sceneOutOfSync && selectedGarments.length > 0 && onReRenderForScene && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-[#D8B979] pl-3 text-xs text-[#9A958C]">
            <span>
              Lighting previewing <strong className="text-[#F5F1E8]">{sceneMeta.label}</strong>.
            </span>
            <button
              type="button"
              onClick={onReRenderForScene}
              className="inline-flex items-center gap-1 font-medium text-[#D8B979] underline underline-offset-4 hover:text-[#E8CFA0]"
            >
              <RefreshCw className="h-3 w-3" />
              Save in {sceneMeta.label}
            </button>
          </div>
        )}
      </div>

      {/* Sleek Two-Column Editorial Spec Bar */}
      <div className="grid grid-cols-1 divide-y divide-white/[0.08] rounded-md border border-white/[0.08] bg-[#111115] sm:grid-cols-12 sm:divide-x sm:divide-y-0">
        {tryOnResult ? (
          <>
            {/* Smart Fit Prediction */}
            <div className="space-y-3 p-5 sm:col-span-7">
              <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#9A958C]">
                Smart Fit Prediction
              </p>

              <div className="flex items-baseline gap-3">
                <span className="font-serif text-5xl font-semibold leading-none text-[#D8B979]">
                  {recommendedSize}
                </span>
                <span className="text-xs leading-snug text-[#9A958C]">
                  Recommended size for {activeModel?.name} (
                  {tryOnResult.fitPreference.toLowerCase()} fit)
                </span>
              </div>

              {fitBreakdown && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-white/[0.08] pt-3 text-xs sm:grid-cols-4">
                  {(
                    [
                      ['Shoulder', fitBreakdown.shoulder],
                      ['Chest', fitBreakdown.chest],
                      ['Waist', fitBreakdown.waist],
                      ['Length', fitBreakdown.length],
                    ] as Array<[string, FitEaseLabel]>
                  ).map(([zone, ease]) => (
                    <div key={zone}>
                      <p className="text-[10px] uppercase tracking-wider text-[#9A958C]">{zone}</p>
                      <p className={cn('font-medium', easeToneClass(ease))}>{ease}</p>
                    </div>
                  ))}
                </div>
              )}

              {fitBreakdown?.items && fitBreakdown.items.length > 1 && (
                <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-[11px] text-[#9A958C]">
                  {fitBreakdown.items.map((itemFit) => (
                    <span key={itemFit.clothingItemId}>
                      {itemFit.category}:{' '}
                      <strong className="font-medium text-[#F5F1E8]">
                        {itemFit.recommendedSize}
                      </strong>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Color Harmony */}
            <div className="flex flex-col justify-between space-y-3 p-5 sm:col-span-5">
              <div className="space-y-2">
                <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#9A958C]">
                  Color Harmony
                </p>
                {tryOnResult.colorHarmonyScore !== null && (
                  <p className="font-serif text-5xl font-semibold leading-none text-[#D8B979]">
                    {tryOnResult.colorHarmonyScore}
                    <span className="ml-1 font-sans text-xs font-normal text-[#9A958C]">
                      /100
                    </span>
                  </p>
                )}
              </div>

              {tryOnResult.colorHarmonyNote && (
                <p className="border-t border-white/[0.08] pt-3 text-xs leading-relaxed text-[#9A958C]">
                  {tryOnResult.colorHarmonyNote}
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col justify-between gap-3 p-5 sm:col-span-12 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#D8B979]">
                Fit Prediction &amp; Color Harmony
              </p>
              <p className="text-xs leading-relaxed text-[#9A958C]">
                Choose pieces on the left rail and click{' '}
                <strong className="font-medium text-[#F5F1E8]">Try On Outfit</strong> for XS–XXL
                tailoring breakdown and undertone harmony analysis.
              </p>
            </div>
            <span className="shrink-0 text-[11px] font-medium uppercase tracking-wider text-[#D8B979]">
              Studio Ready
            </span>
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="outline"
          disabled={!hasRenderedTryOn || generating}
          onClick={() => {
            if (onOpenCompareLook) {
              onOpenCompareLook();
            } else {
              setCompareMode((prev) => !prev);
            }
          }}
          className="gap-2"
          title={
            hasRenderedTryOn
              ? 'Open Era Face-Off side-by-side comparison'
              : 'Run a try-on first to compare looks'
          }
        >
          <Columns2 className="h-4 w-4 text-[#D8B979]" />
          Compare Look
        </Button>

        <Button
          type="button"
          size="lg"
          disabled={selectedGarments.length === 0 || generating || addingToCart}
          onClick={() => onAddToCart(cartSize)}
          className="gap-2 bg-[#D8B979] font-semibold text-[#0A0A0C] hover:bg-[#E8CFA0] sm:min-w-[230px]"
        >
          <ShoppingBag className="h-4 w-4" />
          {addingToCart
            ? 'Adding to Cart...'
            : recommendedSize === 'XS'
            ? 'Add Size XS (S) to Cart'
            : `Add Size ${recommendedSize} to Cart`}
        </Button>
      </div>
    </div>
  );
}
