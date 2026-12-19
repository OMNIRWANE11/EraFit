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
    ambientHint: 'Soft neutral atelier light',
    cssFilter: 'brightness(1.02) contrast(1.03) saturate(1.02)',
    overlayGradient: 'radial-gradient(circle at 50% 15%, rgba(255,255,255,0.12), transparent 60%)',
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
    ambientHint: 'Architectural indoor daylight',
    cssFilter: 'brightness(1.01) contrast(1.06) saturate(0.94) hue-rotate(-3deg)',
    overlayGradient: 'radial-gradient(circle at 50% 10%, rgba(186,230,253,0.14), transparent 56%)',
  },
  {
    value: 'EVENING_DATE',
    label: 'Evening Date',
    ambientHint: 'Warm golden-hour amber',
    cssFilter: 'brightness(0.98) contrast(1.08) saturate(1.12) sepia(0.12)',
    overlayGradient: 'radial-gradient(circle at 22% 20%, rgba(184,93,59,0.22), transparent 55%)',
  },
  {
    value: 'FESTIVE_LIGHTS',
    label: 'Festive Lights',
    ambientHint: 'Celebratory bokeh warmth',
    cssFilter: 'brightness(1.04) contrast(1.07) saturate(1.18) sepia(0.09)',
    overlayGradient:
      'radial-gradient(circle at 20% 18%, rgba(250,204,21,0.2), transparent 44%), radial-gradient(circle at 85% 28%, rgba(184,93,59,0.2), transparent 45%)',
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
      return 'text-[#265A3D]';
    case 'Comfortable':
      return 'text-[#121212]';
    case 'Relaxed':
      return 'text-[#6B655E]';
    case 'Snug':
      return 'text-[#B85D3B]';
    default:
      return 'text-[#121212]';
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
      {/* Museum-Grade 3:4 Editorial Frame with Subtle Dark Studio Mat */}
      <div className="relative overflow-hidden rounded-md border border-[#E4DFD7] bg-[#161513] p-2.5 sm:p-4">
        {compareMode && hasRenderedTryOn && activeModel?.baseImageUrl ? (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            <div className="space-y-2">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[2px] bg-[#1F1D1A]">
                <Image
                  src={activeModel.baseImageUrl}
                  alt={activeModel.name}
                  fill
                  sizes="(max-width: 768px) 48vw, 26vw"
                  className="object-cover object-top"
                />
              </div>
              <p className="text-center text-[11px] uppercase tracking-[0.18em] text-[#E4DFD7]">
                Original
              </p>
            </div>

            <div className="space-y-2">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[2px] bg-[#1F1D1A]">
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
              <p className="text-center text-[11px] uppercase tracking-[0.18em] text-[#F8F6F2]">
                Styled &bull; {recommendedSize}
              </p>
            </div>
          </div>
        ) : (
          <div className="relative mx-auto aspect-[3/4] max-h-[600px] w-full overflow-hidden rounded-[2px] bg-[#1F1D1A]">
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
              <div className="flex h-full flex-col items-center justify-center p-8 text-center text-[#A9A299]">
                <Sparkles className="mb-3 h-7 w-7 text-[#B85D3B]" />
                <p className="font-serif text-xl text-[#F8F6F2]">Atelier Runway Stage</p>
                <p className="mt-1 text-xs text-[#A9A299]">Select a model to preview outfits</p>
              </div>
            )}
          </div>
        )}

        {/* ONLY a minimal frosted Before / After toggle tucked discreetly in top-right */}
        {hasRenderedTryOn && activeModel?.baseImageUrl && !generating && (
          <button
            type="button"
            onClick={() => setCompareMode((prev) => !prev)}
            className="absolute right-5 top-5 z-10 rounded-full border border-white/25 bg-[#121212]/55 px-3 py-1 text-[11px] font-medium tracking-wide text-[#F8F6F2] backdrop-blur-md transition-colors hover:bg-[#121212]/80 sm:right-6 sm:top-6"
          >
            {compareMode ? 'Full Look' : 'Before / After'}
          </button>
        )}

        {/* Frosted Editorial Loading Veil During AI Generation */}
        {generating && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center overflow-hidden bg-[#F6F4EF]/85 p-6 backdrop-blur-md">
            <div
              aria-hidden="true"
              className="animate-atelier-shimmer pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/50 to-transparent"
            />
            <div className="relative w-full max-w-xs space-y-5 text-center">
              <div className="space-y-1">
                <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-[#B85D3B]">
                  Atelier Fitting
                </p>
                <h3 className="font-serif text-2xl font-semibold text-[#121212]">
                  Tailoring {selectedGarments.length} Piece{selectedGarments.length === 1 ? '' : 's'}
                </h3>
                <p className="text-xs text-[#6B655E]">
                  Rendering onto {activeModel?.name || 'model'}
                </p>
              </div>

              <ol className="space-y-2 border-t border-[#E4DFD7] pt-4 text-left">
                {GENERATION_STEPS.map((label, idx) => {
                  const done = idx < activeStepIndex;
                  const current = idx === activeStepIndex;
                  return (
                    <li
                      key={label}
                      className={cn(
                        'flex items-center justify-between py-1 text-xs transition-colors',
                        done
                          ? 'text-[#265A3D]'
                          : current
                          ? 'font-medium text-[#121212]'
                          : 'text-[#6B655E]/60'
                      )}
                    >
                      <span>{label}</span>
                      <span
                        className={cn(
                          'h-1.5 w-1.5 rounded-full',
                          done
                            ? 'bg-[#265A3D]'
                            : current
                            ? 'animate-pulse bg-[#B85D3B]'
                            : 'bg-[#E4DFD7]'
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

      {/* Minimalist Scene Backdrop Strip Cleanly Below Frame */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6B655E]">
            Scene Backdrop
          </span>
          <div className="flex items-center gap-3 text-[11px] text-[#6B655E]">
            <span>{sceneMeta.ambientHint}</span>
            {tryOnResult && (
              <span className="font-medium text-[#B85D3B]">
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
                    ? 'border-[#121212] bg-[#121212] text-[#F8F6F2]'
                    : 'border-[#E4DFD7] bg-[#FCFBF8] text-[#6B655E] hover:border-[#121212] hover:text-[#121212]'
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {sceneOutOfSync && selectedGarments.length > 0 && onReRenderForScene && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-[#B85D3B] pl-3 text-xs text-[#6B655E]">
            <span>
              Previewing lighting for <strong className="text-[#121212]">{sceneMeta.label}</strong>.
            </span>
            <button
              type="button"
              onClick={onReRenderForScene}
              className="inline-flex items-center gap-1 font-medium text-[#121212] underline underline-offset-4 hover:text-[#B85D3B]"
            >
              <RefreshCw className="h-3 w-3" />
              Save in {sceneMeta.label}
            </button>
          </div>
        )}
      </div>

      {/* Two-Column Editorial Spec Strip (Smart Fit Prediction + Color Harmony) */}
      <div className="grid grid-cols-1 divide-y divide-[#E4DFD7] rounded-md border border-[#E4DFD7] bg-[#FCFBF8] sm:grid-cols-12 sm:divide-x sm:divide-y-0">
        {tryOnResult ? (
          <>
            {/* Smart Fit Prediction */}
            <div className="space-y-3 p-5 sm:col-span-7">
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#6B655E]">
                Smart Fit Prediction
              </p>

              <div className="flex items-baseline gap-3">
                <span className="font-serif text-5xl font-semibold leading-none text-[#121212]">
                  {recommendedSize}
                </span>
                <span className="text-xs leading-snug text-[#6B655E]">
                  Recommended size for {activeModel?.name} (
                  {tryOnResult.fitPreference.toLowerCase()} fit)
                </span>
              </div>

              {fitBreakdown && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-[#E4DFD7] pt-3 text-xs sm:grid-cols-4">
                  {(
                    [
                      ['Shoulder', fitBreakdown.shoulder],
                      ['Chest', fitBreakdown.chest],
                      ['Waist', fitBreakdown.waist],
                      ['Length', fitBreakdown.length],
                    ] as Array<[string, FitEaseLabel]>
                  ).map(([zone, ease]) => (
                    <div key={zone}>
                      <p className="text-[10px] uppercase tracking-wider text-[#6B655E]">{zone}</p>
                      <p className={cn('font-medium', easeToneClass(ease))}>{ease}</p>
                    </div>
                  ))}
                </div>
              )}

              {fitBreakdown?.items && fitBreakdown.items.length > 1 && (
                <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-[11px] text-[#6B655E]">
                  {fitBreakdown.items.map((itemFit) => (
                    <span key={itemFit.clothingItemId}>
                      {itemFit.category}:{' '}
                      <strong className="font-medium text-[#121212]">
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
                <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#6B655E]">
                  Color Harmony
                </p>
                {tryOnResult.colorHarmonyScore !== null && (
                  <p className="font-serif text-5xl font-semibold leading-none text-[#B85D3B]">
                    {tryOnResult.colorHarmonyScore}
                    <span className="ml-1 font-sans text-xs font-normal text-[#6B655E]">
                      /100
                    </span>
                  </p>
                )}
              </div>

              {tryOnResult.colorHarmonyNote && (
                <p className="border-t border-[#E4DFD7] pt-3 text-xs leading-relaxed text-[#6B655E]">
                  {tryOnResult.colorHarmonyNote}
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col justify-between gap-3 p-5 sm:col-span-12 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#6B655E]">
                Fit Prediction &amp; Color Harmony
              </p>
              <p className="text-xs leading-relaxed text-[#6B655E]">
                Select pieces from the left rail and press{' '}
                <strong className="font-medium text-[#121212]">Try On Look</strong> to compute XS–XXL
                tailoring breakdown and undertone harmony.
              </p>
            </div>
            <span className="shrink-0 text-[11px] font-medium uppercase tracking-wider text-[#B85D3B]">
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
          <Columns2 className="h-4 w-4 text-[#B85D3B]" />
          Compare Look
        </Button>

        <Button
          type="button"
          size="lg"
          disabled={selectedGarments.length === 0 || generating || addingToCart}
          onClick={() => onAddToCart(cartSize)}
          className="gap-2 sm:min-w-[230px]"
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
