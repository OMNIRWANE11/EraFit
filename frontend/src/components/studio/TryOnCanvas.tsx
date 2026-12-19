'use client';

import * as React from 'react';
import Image from 'next/image';
import {
  CheckCircle2,
  Columns2,
  Loader2,
  Palette,
  RefreshCw,
  Ruler,
  ShoppingBag,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  FashionModel,
  FitEaseLabel,
  TryOnResult,
  TryOnScene,
} from '@/lib/studioApi';
import { cn } from '@/lib/utils';
import { ClothingItem, ClothingSize } from '@/types/erafit';

const SCENE_OPTIONS: Array<{ value: TryOnScene; label: string; ambientHint: string }> = [
  { value: 'STUDIO', label: 'Studio', ambientHint: 'Neutral studio softbox lighting' },
  { value: 'COLLEGE_DAYLIGHT', label: 'College Daylight', ambientHint: 'Crisp natural campus sun' },
  { value: 'CORPORATE_OFFICE', label: 'Corporate Office', ambientHint: 'Clean indoor architectural light' },
  { value: 'EVENING_DATE', label: 'Evening Date', ambientHint: 'Warm ambient golden-hour glow' },
  { value: 'FESTIVE_LIGHTS', label: 'Festive Lights', ambientHint: 'Rich celebratory bokeh warmth' },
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

function easeBadgeClass(label: FitEaseLabel): string {
  switch (label) {
    case 'Exact':
      return 'border-emerald-300 bg-emerald-50 text-emerald-800';
    case 'Comfortable':
      return 'border-sky-300 bg-sky-50 text-sky-800';
    case 'Relaxed':
      return 'border-amber-300 bg-amber-50 text-amber-800';
    case 'Snug':
      return 'border-rose-300 bg-rose-50 text-rose-800';
    default:
      return 'border-border bg-muted text-foreground';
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

  return (
    <Card className="overflow-hidden border-primary/20 shadow-md">
      {/* Top Scene Switcher Bar */}
      <CardHeader className="space-y-3 border-b bg-muted/30 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sun className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Scene Backdrop
            </span>
          </div>
          <div className="flex items-center gap-2">
            {tryOnResult && (
              <Badge variant={cached ? 'success' : 'secondary'} className="text-[11px]">
                {cached ? 'Cached Look (0 Quota)' : 'AI Rendered Look'}
              </Badge>
            )}
            <span className="text-xs text-muted-foreground">{sceneMeta.ambientHint}</span>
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
                  'rounded-xl border px-3 py-1.5 text-xs font-semibold transition',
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
      </CardHeader>

      <CardContent className="space-y-5 p-4 sm:p-5">
        {/* Scene Out-of-Sync Banner */}
        {sceneOutOfSync && selectedGarments.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50/70 px-3.5 py-2 text-xs text-amber-900">
            <span>
              Scene switched to <strong>{sceneMeta.label}</strong>. Re-render to apply backdrop
              lighting.
            </span>
            {onReRenderForScene && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onReRenderForScene}
                className="h-7 gap-1 border-amber-400 bg-white text-xs text-amber-900 hover:bg-amber-100"
              >
                <RefreshCw className="h-3 w-3" />
                Render in {sceneMeta.label}
              </Button>
            )}
          </div>
        )}

        {/* Preview Stage (Single Portrait OR Side-by-Side Comparison) */}
        <div className="relative overflow-hidden rounded-2xl border bg-muted/40">
          {compareMode && hasRenderedTryOn && activeModel?.baseImageUrl ? (
            <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between px-1">
                  <Badge variant="outline" className="text-[11px]">
                    Base Model Portrait
                  </Badge>
                  <span className="text-[11px] text-muted-foreground">{activeModel.name}</span>
                </div>
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border bg-card">
                  <Image
                    src={activeModel.baseImageUrl}
                    alt={activeModel.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 28vw"
                    className="object-cover"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between px-1">
                  <Badge variant="default" className="text-[11px]">
                    Styled AI Try-On
                  </Badge>
                  <span className="text-[11px] text-muted-foreground">
                    Size {recommendedSize} • {tryOnResult?.fitPreference}
                  </span>
                </div>
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border bg-card">
                  <Image
                    src={tryOnResult?.resultImageUrl || activeModel.baseImageUrl}
                    alt={`${activeModel.name} Styled Outfit`}
                    fill
                    sizes="(max-width: 768px) 100vw, 28vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="relative mx-auto aspect-[3/4] max-h-[540px] w-full overflow-hidden bg-gradient-to-b from-muted/30 to-muted/70">
              {tryOnResult?.resultImageUrl || activeModel?.baseImageUrl ? (
                <Image
                  src={tryOnResult?.resultImageUrl || activeModel?.baseImageUrl || ''}
                  alt={
                    tryOnResult
                      ? `${activeModel?.name || 'Model'} outfit try-on preview`
                      : activeModel?.name || 'Fashion model portrait'
                  }
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center text-muted-foreground">
                  <Sparkles className="mb-2 h-8 w-8 text-primary/60" />
                  <p className="text-sm font-medium">Select a model to preview outfits</p>
                </div>
              )}

              {/* Subtle Top Floating Indicators */}
              {activeModel && !generating && (
                <div className="absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="secondary" className="bg-background/90 backdrop-blur-sm">
                    {tryOnResult
                      ? `${tryOnResult.eraSlug.toUpperCase()} • ${tryOnResult.stylingOption.replace('_', ' ')}`
                      : `Model Ready: ${activeModel.name}`}
                  </Badge>
                  <div className="flex items-center gap-1.5">
                    {hasRenderedTryOn && activeModel.baseImageUrl && (
                      <button
                        type="button"
                        onClick={() => setCompareMode((prev) => !prev)}
                        className="rounded-md border bg-background/90 px-2 py-0.5 text-[11px] font-semibold text-foreground shadow-sm backdrop-blur-sm hover:border-primary"
                      >
                        {compareMode ? 'Full Look' : 'Before / After'}
                      </button>
                    )}
                    {selectedGarments.length > 0 && (
                      <Badge variant="outline" className="bg-background/90 backdrop-blur-sm">
                        {selectedGarments.length} piece(s) selected
                      </Badge>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Live Progress Stepper Overlay During Generation */}
          {generating && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/85 p-6 backdrop-blur-md">
              <div className="w-full max-w-sm space-y-4 rounded-2xl border bg-card p-5 shadow-xl">
                <div className="flex items-center gap-2.5">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  <div>
                    <p className="text-sm font-bold text-foreground">Generating Fit Twin Look</p>
                    <p className="text-xs text-muted-foreground">
                      Tailoring {selectedGarments.length} piece(s) onto{' '}
                      {activeModel?.name || 'model'}
                    </p>
                  </div>
                </div>

                <ol className="space-y-2.5">
                  {GENERATION_STEPS.map((label, idx) => {
                    const done = idx < activeStepIndex;
                    const current = idx === activeStepIndex;
                    return (
                      <li
                        key={label}
                        className={cn(
                          'flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-medium transition-all',
                          done
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                            : current
                            ? 'border-primary/40 bg-primary/10 text-foreground shadow-sm'
                            : 'border-border/60 bg-muted/30 text-muted-foreground'
                        )}
                      >
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        ) : current ? (
                          <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-primary" />
                        ) : (
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-muted-foreground/30" />
                        )}
                        <span>{label}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          )}
        </div>

        {/* Smart Fit Prediction & Color Harmony Card */}
        <div className="rounded-2xl border bg-muted/25 p-4 sm:p-5">
          {tryOnResult ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <Ruler className="h-3.5 w-3.5 text-primary" />
                    Smart Fit Prediction
                  </div>
                  <CardTitle className="text-lg">
                    Recommended Indian Size:{' '}
                    <span className="text-primary">{recommendedSize}</span>
                  </CardTitle>
                  <CardDescription>
                    Evaluated for {activeModel?.name} ({tryOnResult.fitPreference.toLowerCase()} fit)
                  </CardDescription>
                </div>

                {tryOnResult.colorHarmonyScore !== null && (
                  <div className="rounded-xl border bg-card px-3.5 py-2 text-right shadow-sm">
                    <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-muted-foreground">
                      <Palette className="h-3.5 w-3.5 text-primary" />
                      Color Harmony
                    </div>
                    <p className="text-xl font-extrabold text-emerald-700">
                      {tryOnResult.colorHarmonyScore}
                      <span className="text-xs font-medium text-muted-foreground">/100</span>
                    </p>
                  </div>
                )}
              </div>

              {/* Per-zone Breakdown Badges */}
              {fitBreakdown && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(
                    [
                      ['Shoulder', fitBreakdown.shoulder],
                      ['Chest', fitBreakdown.chest],
                      ['Waist', fitBreakdown.waist],
                      ['Length', fitBreakdown.length],
                    ] as Array<[string, FitEaseLabel]>
                  ).map(([zone, ease]) => (
                    <div
                      key={zone}
                      className="flex items-center justify-between rounded-xl border bg-card px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-muted-foreground">{zone}</span>
                      <span
                        className={cn(
                          'rounded-md border px-2 py-0.5 text-[11px] font-bold',
                          easeBadgeClass(ease)
                        )}
                      >
                        {ease}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Per-Item Size Chips when multi-piece outfit is rendered */}
              {fitBreakdown?.items && fitBreakdown.items.length > 1 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {fitBreakdown.items.map((itemFit) => (
                    <Badge key={itemFit.clothingItemId} variant="outline" className="bg-card text-[11px]">
                      {itemFit.category}: Size {itemFit.recommendedSize}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Stylist Color Harmony Note */}
              {tryOnResult.colorHarmonyNote && (
                <p className="rounded-xl border bg-card px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                  <strong className="font-semibold text-foreground">Stylist Tip:</strong>{' '}
                  {tryOnResult.colorHarmonyNote}
                </p>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <Ruler className="h-4 w-4 text-primary" />
                  Smart Fit &amp; Color Harmony Engine Ready
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Select garments on the left and click{' '}
                  <strong className="text-foreground">Try On Outfit</strong> to get your tailored
                  XS–XXL recommendation, zone fit breakdown, and undertone match score.
                </p>
              </div>
              <Badge variant="outline" className="w-fit shrink-0">
                ₹0 Mock Mode Ready
              </Badge>
            </div>
          )}
        </div>

        {/* Bottom Action Bar */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant={!onOpenCompareLook && compareMode ? 'secondary' : 'outline'}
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
            <Columns2 className="h-4 w-4 text-primary" />
            Compare Look
          </Button>

          <Button
            type="button"
            disabled={selectedGarments.length === 0 || generating || addingToCart}
            onClick={() => onAddToCart(cartSize)}
            className="gap-2 sm:min-w-[230px]"
          >
            <ShoppingBag className="h-4 w-4" />
            {addingToCart
              ? 'Adding to Cart...'
              : recommendedSize === 'XS'
              ? 'Add Size XS (S in Store) to Cart'
              : `Add Size ${recommendedSize} to Cart`}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
