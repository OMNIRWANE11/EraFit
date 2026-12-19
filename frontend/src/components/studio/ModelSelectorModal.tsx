'use client';

import * as React from 'react';
import Image from 'next/image';
import {
  Check,
  Loader2,
  Lock,
  Plus,
  Ruler,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ApiError } from '@/lib/api';
import { BodyBuild, FashionModel, studioApi, UserStudioQuota } from '@/lib/studioApi';
import { cn } from '@/lib/utils';
import { useEraFitStore } from '@/store/useEraFitStore';

interface ModelSelectorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  models: FashionModel[];
  activeModelId: string;
  quota: UserStudioQuota | null;
  onSelectModel: (model: FashionModel) => void;
  onModelDeleted: (deletedId: string) => void;
  onOpenBuildWizard: () => void;
  onOpenUploadModal: () => void;
}

const BUILD_FILTERS: Array<{ value: 'ALL' | BodyBuild; label: string }> = [
  { value: 'ALL', label: 'All Builds' },
  { value: 'SLIM', label: 'Slim' },
  { value: 'ATHLETIC', label: 'Athletic' },
  { value: 'AVERAGE', label: 'Average' },
  { value: 'CURVY', label: 'Curvy' },
  { value: 'BROAD', label: 'Broad' },
  { value: 'PLUS', label: 'Plus' },
];

type HeightRange = 'ALL' | 'PETITE' | 'MEDIUM' | 'TALL';

function formatFeetInches(heightCm: number): string {
  const totalInches = Math.round(heightCm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}"`;
}

function matchesHeight(heightCm: number, range: HeightRange): boolean {
  if (range === 'PETITE') return heightCm < 165;
  if (range === 'MEDIUM') return heightCm >= 165 && heightCm < 178;
  if (range === 'TALL') return heightCm >= 178;
  return true;
}

export function ModelSelectorModal({
  open,
  onOpenChange,
  models,
  activeModelId,
  quota,
  onSelectModel,
  onModelDeleted,
  onOpenBuildWizard,
  onOpenUploadModal,
}: ModelSelectorModalProps) {
  const pushToast = useEraFitStore((s) => s.pushToast);

  const [tab, setTab] = React.useState<'PRESET' | 'MY_MODELS'>('PRESET');
  const [genderFilter, setGenderFilter] = React.useState<'ALL' | 'FEMALE' | 'MALE'>('ALL');
  const [buildFilter, setBuildFilter] = React.useState<'ALL' | BodyBuild>('ALL');
  const [heightFilter, setHeightFilter] = React.useState<HeightRange>('ALL');
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const presetCount = React.useMemo(
    () => models.filter((m) => m.sourceType === 'PRESET').length,
    [models]
  );
  const myModelsCount = React.useMemo(
    () => models.filter((m) => m.sourceType !== 'PRESET').length,
    [models]
  );

  const filteredModels = React.useMemo(() => {
    return models.filter((m) => {
      if (tab === 'PRESET' && m.sourceType !== 'PRESET') return false;
      if (tab === 'MY_MODELS' && m.sourceType === 'PRESET') return false;
      if (genderFilter !== 'ALL' && m.category !== genderFilter) return false;
      if (buildFilter !== 'ALL' && m.computedBuild !== buildFilter) return false;
      if (!matchesHeight(m.heightCm, heightFilter)) return false;
      return true;
    });
  }, [models, tab, genderFilter, buildFilter, heightFilter]);

  async function handleDelete(e: React.MouseEvent, model: FashionModel) {
    e.stopPropagation();
    if (model.sourceType === 'PRESET') return;
    setDeletingId(model.id);
    try {
      await studioApi.deleteModel(model.id);
      onModelDeleted(model.id);
      pushToast({
        title: 'Model deleted',
        description: `${model.name} has been permanently removed from your account.`,
      });
    } catch (err) {
      pushToast({
        title: 'Delete failed',
        description: err instanceof ApiError ? err.message : 'Unable to delete model.',
        variant: 'error',
      });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      className="max-w-4xl max-h-[90vh] overflow-y-auto"
    >
      <DialogHeader>
        <DialogTitle className="text-2xl">Who wears it?</DialogTitle>
        <DialogDescription>
          Pick an instant Indian preset model, build your custom AI Fit Twin, or upload a private
          full-body photo.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-5">
        {/* Two Prominent Top Action Cards */}
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              onOpenChange(false);
              onOpenBuildWizard();
            }}
            className="group flex items-start gap-3.5 rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 via-amber-50/60 to-card p-4 text-left transition hover:border-orange-400 hover:shadow-md"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white shadow-sm transition group-hover:scale-105">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-foreground">Build Your Fit Twin</p>
                {quota && (
                  <Badge variant="warning" className="text-[10px]">
                    {quota.customModelsUsed}/{quota.customModelsLimit} AI Used
                  </Badge>
                )}
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Dial in skin tone, undertone, hair, height &amp; exact chest/waist/hip measurements.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenChange(false);
              onOpenUploadModal();
            }}
            className="group flex items-start gap-3.5 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/70 via-card to-card p-4 text-left transition hover:border-emerald-400 hover:shadow-md"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm transition group-hover:scale-105">
              <Upload className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-foreground">Upload Your Own Photo</p>
                <Badge variant="success" className="gap-1 text-[10px]">
                  <ShieldCheck className="h-3 w-3" />
                  Private • Never trains AI
                </Badge>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Use your own full-body photo (max 8MB) with encrypted storage and instant delete.
              </p>
            </div>
          </button>
        </div>

        {/* Top Source Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
          <div className="inline-flex rounded-xl border bg-muted/60 p-1">
            <button
              type="button"
              onClick={() => setTab('PRESET')}
              className={cn(
                'rounded-lg px-3.5 py-1.5 text-xs font-bold transition',
                tab === 'PRESET'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              Preset Models (Instant) ({presetCount})
            </button>
            <button
              type="button"
              onClick={() => setTab('MY_MODELS')}
              className={cn(
                'rounded-lg px-3.5 py-1.5 text-xs font-bold transition',
                tab === 'MY_MODELS'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              My Models ({myModelsCount})
            </button>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border bg-card p-0.5">
              {(
                [
                  ['ALL', 'All'],
                  ['FEMALE', 'Women'],
                  ['MALE', 'Men'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setGenderFilter(val)}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-xs font-semibold transition',
                    genderFilter === val
                      ? 'bg-orange-600 text-white shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by build"
              value={buildFilter}
              onChange={(e) => setBuildFilter(e.target.value as 'ALL' | BodyBuild)}
              className="h-8 rounded-lg border border-input bg-card px-2.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {BUILD_FILTERS.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by height"
              value={heightFilter}
              onChange={(e) => setHeightFilter(e.target.value as HeightRange)}
              className="h-8 rounded-lg border border-input bg-card px-2.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="ALL">All Heights</option>
              <option value="PETITE">Petite (&lt; 5&apos;5&quot;)</option>
              <option value="MEDIUM">Medium (5&apos;5&quot;–5&apos;9&quot;)</option>
              <option value="TALL">Tall (5&apos;10&quot;+)</option>
            </select>
          </div>
        </div>

        {/* Model Grid */}
        {filteredModels.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed bg-muted/25 p-10 text-center">
            <p className="text-sm font-semibold text-foreground">
              {tab === 'MY_MODELS'
                ? 'No custom or uploaded models yet'
                : 'No preset models match these filters'}
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              {tab === 'MY_MODELS'
                ? 'Generate your custom AI Fit Twin or upload a private full-body photo above.'
                : 'Reset your Build, Height, or Gender filters to view all preset models.'}
            </p>
            {tab === 'MY_MODELS' && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    onOpenChange(false);
                    onOpenBuildWizard();
                  }}
                  className="gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Build Your Fit Twin
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onOpenChange(false);
                    onOpenUploadModal();
                  }}
                  className="gap-1.5"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload Photo
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredModels.map((model) => {
              const isSelected = model.id === activeModelId;
              const isUserOwned = model.sourceType !== 'PRESET';

              return (
                <div
                  key={model.id}
                  onClick={() => {
                    onSelectModel(model);
                    onOpenChange(false);
                  }}
                  className={cn(
                    'group cursor-pointer overflow-hidden rounded-2xl border bg-card transition hover:-translate-y-0.5 hover:shadow-md',
                    isSelected
                      ? 'border-orange-600 ring-2 ring-orange-600/25'
                      : 'hover:border-orange-400/60'
                  )}
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
                    {model.baseImageUrl ? (
                      <Image
                        src={model.baseImageUrl}
                        alt={model.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 260px"
                        className="object-cover object-top transition duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                        No Preview
                      </div>
                    )}

                    <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                      <Badge
                        variant={isUserOwned ? 'secondary' : 'outline'}
                        className="bg-background/90 text-[10px] backdrop-blur-sm"
                      >
                        {model.sourceType === 'PRESET'
                          ? model.category === 'FEMALE'
                            ? 'Women • Preset'
                            : 'Men • Preset'
                          : model.sourceType === 'UPLOADED'
                          ? 'Private Upload'
                          : 'Custom AI'}
                      </Badge>

                      {isUserOwned && (
                        <button
                          type="button"
                          disabled={deletingId === model.id}
                          onClick={(e) => void handleDelete(e, model)}
                          title="Delete this model"
                          className="flex h-7 w-7 items-center justify-center rounded-lg border bg-background/90 text-muted-foreground shadow-sm backdrop-blur-sm transition hover:border-destructive hover:text-destructive"
                        >
                          {deletingId === model.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      )}
                    </div>

                    {model.isPrivate && isUserOwned && (
                      <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-md bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                        <Lock className="h-2.5 w-2.5" />
                        Private
                      </span>
                    )}
                  </div>

                  <div className="space-y-2.5 p-3.5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-foreground">{model.name}</p>
                        <span className="shrink-0 text-[11px] font-semibold text-orange-700">
                          {model.computedBuild}
                        </span>
                      </div>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Ruler className="h-3 w-3 text-orange-600" />
                        {Math.round(model.heightCm)} cm ({formatFeetInches(model.heightCm)}) •{' '}
                        {model.undertone}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {model.skinTone} • {model.computedBodyShape.replace('_', ' ')}
                      </p>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant={isSelected ? 'default' : 'outline'}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectModel(model);
                        onOpenChange(false);
                      }}
                      className="w-full gap-1.5"
                    >
                      {isSelected ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Selected
                        </>
                      ) : (
                        'Select'
                      )}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Dialog>
  );
}
