'use client';

import * as React from 'react';
import Image from 'next/image';
import {
  Check,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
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

function titleCase(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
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
      className="max-h-[90vh] max-w-4xl overflow-y-auto"
    >
      <DialogHeader>
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#B85D3B]">
          Atelier Model Roster
        </p>
        <DialogTitle className="text-3xl">Who wears it?</DialogTitle>
        <DialogDescription>
          Choose an instant Indian preset model, commission a custom AI Fit Twin, or upload your
          own private full-body portrait.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-6">
        {/* Two Editorial Action Cards */}
        <div className="grid gap-3.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              onOpenChange(false);
              onOpenBuildWizard();
            }}
            className="group flex items-start gap-4 rounded-md border border-[#E4DFD7] bg-[#FFFFFF] p-4 text-left transition-colors hover:border-[#121212]"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#121212] text-[#F8F6F2]">
              <Sparkles className="h-4 w-4 text-[#B85D3B]" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-serif text-lg font-semibold leading-none text-[#121212]">
                  Build Your Fit Twin
                </p>
                {quota && (
                  <span className="text-[11px] font-medium text-[#B85D3B]">
                    {quota.customModelsUsed}/{quota.customModelsLimit} AI Used
                  </span>
                )}
              </div>
              <p className="text-xs leading-relaxed text-[#6B655E]">
                Configure undertone, hair, complexion, and exact chest, waist, and hip proportions.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenChange(false);
              onOpenUploadModal();
            }}
            className="group flex items-start gap-4 rounded-md border border-[#E4DFD7] bg-[#FFFFFF] p-4 text-left transition-colors hover:border-[#121212]"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#E4DFD7] bg-[#F6F4EF] text-[#121212]">
              <Upload className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-serif text-lg font-semibold leading-none text-[#121212]">
                  Upload Your Own Photo
                </p>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#265A3D]">
                  <ShieldCheck className="h-3 w-3" />
                  Private
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#6B655E]">
                Full-body photo (max 8MB) &bull; encrypted storage &bull; never trains AI.
              </p>
            </div>
          </button>
        </div>

        {/* Underline Source Tabs & Filters */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4DFD7] pb-3">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setTab('PRESET')}
              className={cn(
                '-mb-[13px] border-b-2 pb-3 text-xs font-medium tracking-wide transition-colors',
                tab === 'PRESET'
                  ? 'border-[#121212] text-[#121212]'
                  : 'border-transparent text-[#6B655E] hover:text-[#121212]'
              )}
            >
              Preset Models ({presetCount})
            </button>
            <button
              type="button"
              onClick={() => setTab('MY_MODELS')}
              className={cn(
                '-mb-[13px] border-b-2 pb-3 text-xs font-medium tracking-wide transition-colors',
                tab === 'MY_MODELS'
                  ? 'border-[#121212] text-[#121212]'
                  : 'border-transparent text-[#6B655E] hover:text-[#121212]'
              )}
            >
              My Models ({myModelsCount})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border border-[#E4DFD7] bg-[#F6F4EF] p-0.5">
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
                    'rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors',
                    genderFilter === val
                      ? 'bg-[#121212] text-[#F8F6F2]'
                      : 'text-[#6B655E] hover:text-[#121212]'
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
              className="h-8 rounded-md border border-[#E4DFD7] bg-[#FFFFFF] px-2.5 text-xs font-medium text-[#121212] focus:border-[#121212] focus:outline-none"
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
              className="h-8 rounded-md border border-[#E4DFD7] bg-[#FFFFFF] px-2.5 text-xs font-medium text-[#121212] focus:border-[#121212] focus:outline-none"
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
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-[#E4DFD7] bg-[#F6F4EF]/50 p-10 text-center">
            <p className="font-serif text-xl font-semibold text-[#121212]">
              {tab === 'MY_MODELS'
                ? 'No custom or uploaded models yet'
                : 'No preset models match these filters'}
            </p>
            <p className="mt-1 max-w-md text-xs text-[#6B655E]">
              {tab === 'MY_MODELS'
                ? 'Create a custom AI Fit Twin or upload a private full-body photo above.'
                : 'Reset Build, Height, or Gender filters to view all studio models.'}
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
                    'group cursor-pointer overflow-hidden rounded-md border bg-[#FFFFFF] transition-colors',
                    isSelected
                      ? 'border-[#121212] ring-1 ring-[#121212]'
                      : 'border-[#E4DFD7] hover:border-[#121212]'
                  )}
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#EFECE6]">
                    {model.baseImageUrl ? (
                      <Image
                        src={model.baseImageUrl}
                        alt={model.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 260px"
                        className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-[#6B655E]">
                        No Preview
                      </div>
                    )}

                    <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                      <span className="rounded-sm bg-[#FCFBF8]/90 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#121212] backdrop-blur-sm">
                        {model.sourceType === 'PRESET'
                          ? model.category === 'FEMALE'
                            ? 'Women'
                            : 'Men'
                          : model.sourceType === 'UPLOADED'
                          ? 'Private'
                          : 'AI Twin'}
                      </span>

                      {isUserOwned && (
                        <button
                          type="button"
                          disabled={deletingId === model.id}
                          onClick={(e) => void handleDelete(e, model)}
                          title="Delete this model"
                          className="flex h-7 w-7 items-center justify-center rounded-sm border border-[#E4DFD7] bg-[#FCFBF8]/95 text-[#6B655E] backdrop-blur-sm transition-colors hover:border-[#8F2D2D] hover:text-[#8F2D2D]"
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
                      <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-sm bg-[#121212]/75 px-2 py-0.5 text-[10px] font-medium text-[#F8F6F2] backdrop-blur-sm">
                        <Lock className="h-2.5 w-2.5" />
                        Private
                      </span>
                    )}
                  </div>

                  <div className="space-y-3 p-4">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate font-serif text-lg font-semibold text-[#121212]">
                          {model.name}
                        </p>
                        <span className="shrink-0 text-[11px] font-medium text-[#B85D3B]">
                          {titleCase(model.computedBuild)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#6B655E]">
                        {Math.round(model.heightCm)} cm ({formatFeetInches(model.heightCm)}) &bull;{' '}
                        {titleCase(model.undertone)}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-[#6B655E]/85">
                        {model.skinTone} &bull; {model.computedBodyShape.replace('_', ' ')}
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
                          <span>Selected</span>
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
