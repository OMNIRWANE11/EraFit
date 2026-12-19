'use client';

import * as React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Loader2,
  UserCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { ApiError } from '@/lib/api';
import {
  BodyBuild,
  BodyShape,
  FashionModel,
  ModelCategory,
  SkinUndertone,
  studioApi,
  UserStudioQuota,
} from '@/lib/studioApi';
import { cn } from '@/lib/utils';
import { useEraFitStore } from '@/store/useEraFitStore';

interface BuildModelWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'edit';
  editModel?: FashionModel | null;
  quota: UserStudioQuota | null;
  onCreated: (model: FashionModel, quota: UserStudioQuota) => void;
  onUpdated: (model: FashionModel) => void;
}

const REGIONS = [
  'North Indian',
  'South Indian',
  'East Indian',
  'Northeast Indian',
  'Pan-Indian',
  'Global',
];

const AGE_BRACKETS = ['Early 20s', 'Late 20s', 'Early 30s', '40s', '50s'];

const SKIN_TONES = [
  { label: 'Fair Ivory', hex: '#F6DFCC', short: 'Light' },
  { label: 'Light Honey', hex: '#E8BF9C', short: 'Light-Med' },
  { label: 'Medium Wheatish', hex: '#D29E73', short: 'Wheatish' },
  { label: 'Warm Olive', hex: '#B88052', short: 'Olive' },
  { label: 'Warm Golden Dusky', hex: '#8D5836', short: 'Dusky' },
  { label: 'Deep Espresso', hex: '#56331F', short: 'Deep' },
];

const HAIR_COLORS = [
  'Jet Black',
  'Natural Black',
  'Espresso Brown',
  'Dark Chestnut',
  'Warm Auburn',
  'Salt & Pepper',
];

const HAIR_STYLES_BY_CAT: Record<ModelCategory, string[]> = {
  FEMALE: [
    'Long Wavy Layers',
    'Sleek Shoulder Lob',
    'Soft Curtain Waves',
    'Voluminous Textured Curls',
    'Sleek High Ponytail',
    'Classic Bob',
  ],
  MALE: [
    'Textured Taper Fade',
    'Messy Curly Crop',
    'Slick Side Part',
    'Classic Short Side-Swept',
    'Medium Layered Quiff',
    'Clean Buzz Cut',
  ],
};

const FACIAL_HAIR_OPTIONS = [
  'None',
  'Light Designer Stubble',
  'Trimmed Full Beard',
  'Neat Moustache & Goatee',
  'Full Classic Beard',
];

const GLASSES_OPTIONS = [
  'None',
  'Thin Tortoiseshell Frames',
  'Matte Black Round Frames',
  'Classic Silver Wireframes',
  'Gold Rim Round',
];

interface QuickBuildPreset {
  label: string;
  heightCm: number;
  weightKg: number;
  chestCm: number;
  waistCm: number;
  hipsCm: number;
  shoulderCm: number;
}

const QUICK_BUILDS: Record<ModelCategory, QuickBuildPreset[]> = {
  FEMALE: [
    { label: 'Slim / Petite', heightCm: 158, weightKg: 49, chestCm: 84, waistCm: 65, hipsCm: 90, shoulderCm: 36 },
    { label: 'Athletic', heightCm: 166, weightKg: 57, chestCm: 90, waistCm: 70, hipsCm: 94, shoulderCm: 39.5 },
    { label: 'Average', heightCm: 165, weightKg: 62, chestCm: 93, waistCm: 77, hipsCm: 98, shoulderCm: 39 },
    { label: 'Curvy', heightCm: 163, weightKg: 67, chestCm: 95, waistCm: 76, hipsCm: 106, shoulderCm: 38 },
    { label: 'Plus', heightCm: 166, weightKg: 84, chestCm: 108, waistCm: 96, hipsCm: 114, shoulderCm: 41.5 },
  ],
  MALE: [
    { label: 'Slim', heightCm: 170, weightKg: 56, chestCm: 89, waistCm: 74, hipsCm: 89, shoulderCm: 42 },
    { label: 'Athletic', heightCm: 175, weightKg: 69, chestCm: 96, waistCm: 78, hipsCm: 93, shoulderCm: 46 },
    { label: 'Average', heightCm: 178, weightKg: 79, chestCm: 101, waistCm: 86, hipsCm: 99, shoulderCm: 45.5 },
    { label: 'Broad', heightCm: 185, weightKg: 90, chestCm: 110, waistCm: 91, hipsCm: 103, shoulderCm: 49.5 },
    { label: 'Plus', heightCm: 178, weightKg: 98, chestCm: 116, waistCm: 105, hipsCm: 112, shoulderCm: 48.5 },
  ],
};

function cmToInches(cm: number): number {
  return Number((cm / 2.54).toFixed(1));
}

function inchesToCm(inches: number): number {
  return Number((inches * 2.54).toFixed(1));
}

function kgToLbs(kg: number): number {
  return Math.round(kg * 2.20462);
}

function lbsToKg(lbs: number): number {
  return Number((lbs / 2.20462).toFixed(1));
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function computeLocalAnatomyPreview(params: {
  category: ModelCategory;
  heightCm: number;
  weightKg: number;
  chestCm: number;
  waistCm: number;
  hipsCm: number;
  shoulderCm: number;
}): {
  bmi: number;
  build: BodyBuild;
  shape: BodyShape;
  indianSize: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
} {
  const { category, heightCm, weightKg, chestCm, waistCm, hipsCm, shoulderCm } = params;
  const heightM = Math.max(1.2, heightCm / 100);
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));
  const waistToHip = waistCm / Math.max(1, hipsCm);
  const chestToWaist = chestCm / Math.max(1, waistCm);
  const waistToChest = waistCm / Math.max(1, chestCm);
  const shoulderBand = shoulderCm * 2.15;
  const bustHipDiffRatio = Math.abs(chestCm - hipsCm) / Math.max(chestCm, hipsCm);

  let build: BodyBuild = 'AVERAGE';
  if (bmi >= 29.0 || (category === 'FEMALE' && waistCm >= 98) || (category === 'MALE' && waistCm >= 104)) {
    build = 'PLUS';
  } else if (
    category === 'FEMALE' &&
    ((bmi >= 23.5 && hipsCm - waistCm >= 20) || (waistToHip <= 0.76 && hipsCm >= 98))
  ) {
    build = 'CURVY';
  } else if (bmi < 19.8) {
    build = 'SLIM';
  } else if ((shoulderCm >= 47 && (bmi >= 24.5 || chestCm >= 106)) || (bmi >= 25.5 && chestToWaist >= 1.15)) {
    build = 'BROAD';
  } else if (
    category === 'MALE'
      ? bmi < 25.5 && chestToWaist >= 1.2
      : bmi <= 23.2 && shoulderCm >= 39 && waistToHip <= 0.78
  ) {
    build = 'ATHLETIC';
  }

  let shape: BodyShape = 'RECTANGLE';
  if (waistToHip >= 0.87 && waistToChest >= 0.88) {
    shape = 'APPLE';
  } else if (waistToHip <= 0.76 && waistToChest <= 0.79 && bustHipDiffRatio <= 0.08) {
    shape = 'HOURGLASS';
  } else if (hipsCm - chestCm >= 5 || (shoulderBand < hipsCm * 0.92 && waistToHip <= 0.83)) {
    shape = 'PEAR';
  } else if ((shoulderBand > hipsCm * 1.03 || chestCm - hipsCm >= 6) && waistToChest <= 0.88) {
    shape = 'INVERTED_TRIANGLE';
  }

  let indianSize: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' = 'M';
  if (category === 'FEMALE') {
    if (chestCm < 82) indianSize = 'XS';
    else if (chestCm < 87) indianSize = 'S';
    else if (chestCm < 92) indianSize = 'M';
    else if (chestCm < 98) indianSize = 'L';
    else if (chestCm < 105) indianSize = 'XL';
    else indianSize = 'XXL';
  } else {
    if (chestCm < 90) indianSize = 'XS';
    else if (chestCm < 95) indianSize = 'S';
    else if (chestCm < 101) indianSize = 'M';
    else if (chestCm < 107) indianSize = 'L';
    else if (chestCm < 114) indianSize = 'XL';
    else indianSize = 'XXL';
  }

  return { bmi, build, shape, indianSize };
}

export function BuildModelWizard({
  open,
  onOpenChange,
  mode,
  editModel,
  quota,
  onCreated,
  onUpdated,
}: BuildModelWizardProps) {
  const pushToast = useEraFitStore((s) => s.pushToast);

  const isEditMode = mode === 'edit' && Boolean(editModel);
  const isPresetClone = isEditMode && editModel?.sourceType === 'PRESET';

  const [step, setStep] = React.useState<1 | 2>(1);
  const [unitSystem, setUnitSystem] = React.useState<'METRIC' | 'IMPERIAL'>('METRIC');
  const [moreDetailOpen, setMoreDetailOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  // Step 1 fields
  const [name, setName] = React.useState('My Fit Twin');
  const [category, setCategory] = React.useState<ModelCategory>('FEMALE');
  const [ethnicity, setEthnicity] = React.useState('North Indian');
  const [ageBracket, setAgeBracket] = React.useState('Early 20s');
  const [skinTone, setSkinTone] = React.useState('Medium Wheatish');
  const [undertone, setUndertone] = React.useState<SkinUndertone>('WARM');
  const [hairColor, setHairColor] = React.useState('Natural Black');
  const [hairStyle, setHairStyle] = React.useState('Long Wavy Layers');
  const [facialHair, setFacialHair] = React.useState('None');
  const [glasses, setGlasses] = React.useState('None');
  const [extraNotes, setExtraNotes] = React.useState('');

  // Step 2 measurements (stored canonically in cm & kg)
  const [heightCm, setHeightCm] = React.useState(165);
  const [weightKg, setWeightKg] = React.useState(57);
  const [chestCm, setChestCm] = React.useState(90);
  const [waistCm, setWaistCm] = React.useState(70);
  const [hipsCm, setHipsCm] = React.useState(94);
  const [shoulderCm, setShoulderCm] = React.useState(39.5);

  React.useEffect(() => {
    if (!open) return;

    if (mode === 'edit' && editModel) {
      setStep(2);
      setName(
        editModel.sourceType === 'PRESET' ? `${editModel.name} (Custom)` : editModel.name
      );
      setCategory(editModel.category);
      setEthnicity(editModel.ethnicity);
      setAgeBracket(editModel.ageBracket);
      setSkinTone(editModel.skinTone);
      setUndertone(editModel.undertone);
      setHairColor(editModel.hairColor);
      setHairStyle(editModel.hairStyle);
      setFacialHair(editModel.facialHair || 'None');
      setGlasses(editModel.glasses || 'None');
      setExtraNotes(editModel.extraNotes || '');
      setHeightCm(editModel.heightCm);
      setWeightKg(editModel.weightKg);
      setChestCm(editModel.chestCm);
      setWaistCm(editModel.waistCm);
      setHipsCm(editModel.hipsCm);
      setShoulderCm(editModel.shoulderCm);
    } else {
      setStep(1);
      setName('My Fit Twin');
      setCategory('FEMALE');
      setEthnicity('North Indian');
      setAgeBracket('Early 20s');
      setSkinTone('Medium Wheatish');
      setUndertone('WARM');
      setHairColor('Natural Black');
      setHairStyle('Long Wavy Layers');
      setFacialHair('None');
      setGlasses('None');
      setExtraNotes('');
      setHeightCm(165);
      setWeightKg(57);
      setChestCm(90);
      setWaistCm(70);
      setHipsCm(94);
      setShoulderCm(39.5);
    }
  }, [open, mode, editModel]);

  function handleCategorySwitch(nextCat: ModelCategory) {
    setCategory(nextCat);
    setHairStyle(HAIR_STYLES_BY_CAT[nextCat][0]);
    if (nextCat === 'FEMALE') {
      setFacialHair('None');
      setHeightCm(165);
      setWeightKg(57);
      setChestCm(90);
      setWaistCm(70);
      setHipsCm(94);
      setShoulderCm(39.5);
    } else {
      setFacialHair('Light Designer Stubble');
      setHeightCm(175);
      setWeightKg(69);
      setChestCm(96);
      setWaistCm(78);
      setHipsCm(93);
      setShoulderCm(46);
    }
  }

  function applyQuickPreset(preset: QuickBuildPreset) {
    setHeightCm(preset.heightCm);
    setWeightKg(preset.weightKg);
    setChestCm(preset.chestCm);
    setWaistCm(preset.waistCm);
    setHipsCm(preset.hipsCm);
    setShoulderCm(preset.shoulderCm);
  }

  const anatomyPreview = React.useMemo(
    () =>
      computeLocalAnatomyPreview({
        category,
        heightCm,
        weightKg,
        chestCm,
        waistCm,
        hipsCm,
        shoulderCm,
      }),
    [category, heightCm, weightKg, chestCm, waistCm, hipsCm, shoulderCm]
  );

  const totalInches = Math.round(heightCm / 2.54);
  const feetPart = Math.floor(totalInches / 12);
  const inchesPart = totalInches % 12;

  const customQuotaFull =
    Boolean(quota) && quota!.customModelsUsed >= quota!.customModelsLimit;

  async function handleSubmit() {
    if (!name.trim()) {
      pushToast({ title: 'Enter a model name', variant: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      if (isEditMode && editModel && editModel.sourceType !== 'PRESET') {
        const res = await studioApi.updateModel(editModel.id, {
          name: name.trim(),
          heightCm,
          weightKg,
          chestCm,
          waistCm,
          hipsCm,
          shoulderCm,
        });
        onUpdated(res.model);
        pushToast({
          title: 'Measurements Updated',
          description: `${res.model.name} updated (${res.anatomy.computedBuild} / ${res.anatomy.computedBodyShape}).`,
        });
        onOpenChange(false);
        return;
      }

      const res = await studioApi.generateModel({
        name: name.trim(),
        category,
        ethnicity,
        ageBracket,
        skinTone,
        undertone,
        hairColor,
        hairStyle,
        facialHair: category === 'MALE' && facialHair !== 'None' ? facialHair : null,
        glasses: glasses !== 'None' ? glasses : null,
        extraNotes: extraNotes.trim() ? extraNotes.trim().slice(0, 200) : null,
        heightCm,
        weightKg,
        chestCm,
        waistCm,
        hipsCm,
        shoulderCm,
        isDefault: true,
        isPrivate: true,
      });

      onCreated(res.model, res.quota);
      pushToast({
        title: 'AI Fit Twin Generated',
        description: `${res.model.name} is ready (${res.anatomy.computedBuild} / ${res.anatomy.computedBodyShape}).`,
      });
      onOpenChange(false);
    } catch (err) {
      pushToast({
        title: isEditMode && !isPresetClone ? 'Save failed' : 'Generation failed',
        description:
          err instanceof ApiError ? err.message : 'Unable to save or generate model.',
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      className="max-h-[90vh] max-w-3xl overflow-y-auto"
    >
      <DialogHeader>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#B85D3B]">
            {isEditMode && !isPresetClone
              ? 'Atelier Tailoring Specs'
              : isPresetClone
              ? 'Personalize Preset'
              : `Step ${step} of 2 \u2022 Fit Twin Commission`}
          </span>
          {quota && (!isEditMode || isPresetClone) && (
            <span className="text-[11px] text-[#6B655E]">
              Custom Quota: {quota.customModelsUsed}/{quota.customModelsLimit}
            </span>
          )}
        </div>
        <DialogTitle className="text-3xl">
          {isEditMode && !isPresetClone
            ? `Update ${editModel?.name || 'Model'} Measurements`
            : isPresetClone
            ? `Personalize ${editModel?.name}`
            : step === 1
            ? 'Appearance & Complexion'
            : 'Real Body Measurements'}
        </DialogTitle>
        <DialogDescription>
          {isEditMode && !isPresetClone
            ? 'Adjust body proportions without spending image generation credits.'
            : step === 1
            ? 'Configure likeness, skin tone, and undertone before setting body proportions.'
            : 'Dial in measurements in metric or imperial to auto-compute silhouette and Indian sizing.'}
        </DialogDescription>
      </DialogHeader>

      {isPresetClone && (
        <div className="mb-5 rounded-md border border-[#E8CFC4] bg-[#FAF1EC] px-4 py-3 text-xs text-[#6B3B28]">
          <strong className="font-semibold text-[#121212]">{editModel?.name}</strong> is a shared
          preset. Saving custom proportions creates your own private Fit Twin (
          {quota?.customModelsUsed ?? 0}/{quota?.customModelsLimit ?? 2} quota).
        </div>
      )}

      {step === 1 ? (
        <div className="space-y-6">
          {/* Model Name + Category */}
          <div className="grid gap-4 sm:grid-cols-12">
            <div className="space-y-1.5 sm:col-span-7">
              <Label htmlFor="wizard-model-name" className="text-xs uppercase tracking-wider text-[#6B655E]">
                Model Name
              </Label>
              <Input
                id="wizard-model-name"
                value={name}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav Studio Twin"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-5">
              <Label className="text-xs uppercase tracking-wider text-[#6B655E]">Category</Label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['FEMALE', 'Female'],
                    ['MALE', 'Male'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => handleCategorySwitch(val)}
                    className={cn(
                      'flex h-10 items-center justify-center gap-1.5 rounded-md border text-xs font-medium transition-colors',
                      category === val
                        ? 'border-[#121212] bg-[#121212] text-[#F8F6F2]'
                        : 'border-[#E4DFD7] bg-[#FFFFFF] text-[#121212] hover:border-[#121212]'
                    )}
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Region / Look */}
          <div className="space-y-2.5 border-t border-[#E4DFD7] pt-5">
            <Label className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6B655E]">
              Region / Look
            </Label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {REGIONS.map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setEthnicity(reg)}
                  className={cn(
                    'rounded-md border px-3 py-2 text-xs font-medium transition-colors',
                    ethnicity === reg
                      ? 'border-[#121212] bg-[#121212] text-[#F8F6F2]'
                      : 'border-[#E4DFD7] bg-[#FFFFFF] text-[#6B655E] hover:border-[#121212] hover:text-[#121212]'
                  )}
                >
                  {reg}
                </button>
              ))}
            </div>
          </div>

          {/* Age Bracket */}
          <div className="space-y-2.5 border-t border-[#E4DFD7] pt-5">
            <Label className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6B655E]">
              Age Bracket
            </Label>
            <div className="flex flex-wrap gap-2">
              {AGE_BRACKETS.map((age) => (
                <button
                  key={age}
                  type="button"
                  onClick={() => setAgeBracket(age)}
                  className={cn(
                    'rounded-md border px-3.5 py-2 text-xs font-medium transition-colors',
                    ageBracket === age
                      ? 'border-[#121212] bg-[#121212] text-[#F8F6F2]'
                      : 'border-[#E4DFD7] bg-[#FFFFFF] text-[#6B655E] hover:border-[#121212] hover:text-[#121212]'
                  )}
                >
                  {age}
                </button>
              ))}
            </div>
          </div>

          {/* Skin Tone Swatches + Undertone Toggle */}
          <div className="space-y-3 border-t border-[#E4DFD7] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6B655E]">
                Skin Tone &amp; Undertone
              </Label>
              <div className="inline-flex rounded-md border border-[#E4DFD7] bg-[#F6F4EF] p-0.5">
                {(['WARM', 'NEUTRAL', 'COOL'] as const).map((ut) => (
                  <button
                    key={ut}
                    type="button"
                    onClick={() => setUndertone(ut)}
                    className={cn(
                      'rounded-[4px] px-2.5 py-1 text-[11px] font-medium transition-colors',
                      undertone === ut
                        ? 'bg-[#121212] text-[#F8F6F2]'
                        : 'text-[#6B655E] hover:text-[#121212]'
                    )}
                  >
                    {ut.charAt(0) + ut.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {SKIN_TONES.map((swatch) => {
                const selected = skinTone === swatch.label;
                return (
                  <button
                    key={swatch.label}
                    type="button"
                    onClick={() => setSkinTone(swatch.label)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-md border p-2.5 text-left transition-colors',
                      selected
                        ? 'border-[#121212] bg-[#FFFFFF] ring-1 ring-[#121212]'
                        : 'border-[#E4DFD7] bg-[#FFFFFF] hover:border-[#B8B0A4]'
                    )}
                  >
                    <span
                      className="h-6 w-6 shrink-0 rounded-full border border-black/15"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-[#121212]">{swatch.label}</p>
                      <p className="text-[10px] text-[#6B655E]">{swatch.short}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Collapsible Accordion: Hair, Beard, Glasses, Notes */}
          <div className="overflow-hidden rounded-md border border-[#E4DFD7] bg-[#FFFFFF]">
            <button
              type="button"
              onClick={() => setMoreDetailOpen((prev) => !prev)}
              className="flex w-full items-center justify-between bg-[#F6F4EF]/70 px-4 py-3 text-left text-xs font-medium text-[#121212] transition-colors hover:bg-[#EFECE6]"
            >
              <span>More detail — hair, beard, glasses, notes</span>
              {moreDetailOpen ? (
                <ChevronUp className="h-4 w-4 text-[#6B655E]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#6B655E]" />
              )}
            </button>

            {moreDetailOpen && (
              <div className="space-y-4 border-t border-[#E4DFD7] p-4">
                <div className="space-y-1.5">
                  <Label className="text-xs text-[#6B655E]">Hair Color</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {HAIR_COLORS.map((hc) => (
                      <button
                        key={hc}
                        type="button"
                        onClick={() => setHairColor(hc)}
                        className={cn(
                          'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                          hairColor === hc
                            ? 'border-[#121212] bg-[#121212] text-[#F8F6F2]'
                            : 'border-[#E4DFD7] bg-[#FCFBF8] text-[#6B655E] hover:text-[#121212]'
                        )}
                      >
                        {hc}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-[#6B655E]">Hair Style</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {HAIR_STYLES_BY_CAT[category].map((hs) => (
                      <button
                        key={hs}
                        type="button"
                        onClick={() => setHairStyle(hs)}
                        className={cn(
                          'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                          hairStyle === hs
                            ? 'border-[#121212] bg-[#121212] text-[#F8F6F2]'
                            : 'border-[#E4DFD7] bg-[#FCFBF8] text-[#6B655E] hover:text-[#121212]'
                        )}
                      >
                        {hs}
                      </button>
                    ))}
                  </div>
                </div>

                {category === 'MALE' && (
                  <div className="space-y-1.5">
                    <Label className="text-xs text-[#6B655E]">Facial Hair</Label>
                    <div className="flex flex-wrap gap-1.5">
                      {FACIAL_HAIR_OPTIONS.map((fh) => (
                        <button
                          key={fh}
                          type="button"
                          onClick={() => setFacialHair(fh)}
                          className={cn(
                            'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                            facialHair === fh
                              ? 'border-[#121212] bg-[#121212] text-[#F8F6F2]'
                              : 'border-[#E4DFD7] bg-[#FCFBF8] text-[#6B655E] hover:text-[#121212]'
                          )}
                        >
                          {fh}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label className="text-xs text-[#6B655E]">Glasses</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {GLASSES_OPTIONS.map((gl) => (
                      <button
                        key={gl}
                        type="button"
                        onClick={() => setGlasses(gl)}
                        className={cn(
                          'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                          glasses === gl
                            ? 'border-[#121212] bg-[#121212] text-[#F8F6F2]'
                            : 'border-[#E4DFD7] bg-[#FCFBF8] text-[#6B655E] hover:text-[#121212]'
                        )}
                      >
                        {gl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="wizard-extra-notes" className="text-xs text-[#6B655E]">
                      Anything else
                    </Label>
                    <span className="text-[11px] text-[#6B655E]">{extraNotes.length}/200</span>
                  </div>
                  <textarea
                    id="wizard-extra-notes"
                    rows={2}
                    maxLength={200}
                    value={extraNotes}
                    onChange={(e) => setExtraNotes(e.target.value.slice(0, 200))}
                    placeholder="Optional notes, e.g. confident editorial stance, warm smile..."
                    className="w-full rounded-md border border-[#E4DFD7] bg-[#FFFFFF] px-3 py-2 text-xs text-[#121212] placeholder:text-[#6B655E]/70 focus:border-[#121212] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E4DFD7] pt-5">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={() => setStep(2)} className="gap-1.5">
              Next: Body Measurements
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {isEditMode && (
            <div className="space-y-1.5">
              <Label htmlFor="wizard-edit-name" className="text-xs uppercase tracking-wider text-[#6B655E]">
                Model Name
              </Label>
              <Input
                id="wizard-edit-name"
                value={name}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          {/* Quick Pick Build + Unit Toggle */}
          <div className="flex flex-col gap-3 rounded-md border border-[#E4DFD7] bg-[#F6F4EF]/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#121212]">
                Quick Pick Build Presets
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_BUILDS[category].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyQuickPreset(preset)}
                    className="rounded-md border border-[#E4DFD7] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-medium text-[#121212] transition-colors hover:border-[#121212]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="inline-flex shrink-0 self-start rounded-md border border-[#E4DFD7] bg-[#FFFFFF] p-0.5">
              <button
                type="button"
                onClick={() => setUnitSystem('METRIC')}
                className={cn(
                  'rounded-[4px] px-3 py-1 text-xs font-medium transition-colors',
                  unitSystem === 'METRIC'
                    ? 'bg-[#121212] text-[#F8F6F2]'
                    : 'text-[#6B655E] hover:text-[#121212]'
                )}
              >
                cm / kg
              </button>
              <button
                type="button"
                onClick={() => setUnitSystem('IMPERIAL')}
                className={cn(
                  'rounded-[4px] px-3 py-1 text-xs font-medium transition-colors',
                  unitSystem === 'IMPERIAL'
                    ? 'bg-[#121212] text-[#F8F6F2]'
                    : 'text-[#6B655E] hover:text-[#121212]'
                )}
              >
                ft-in / lbs
              </button>
            </div>
          </div>

          {/* Interactive Sliders + Numeric Inputs */}
          <div className="grid gap-3.5 sm:grid-cols-2">
            {/* Height */}
            <div className="space-y-2 rounded-md border border-[#E4DFD7] bg-[#FFFFFF] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs font-medium text-[#121212]">Height</Label>
                {unitSystem === 'METRIC' ? (
                  <div className="flex items-center gap-1.5">
                    <Input
                      type="number"
                      min={130}
                      max={220}
                      value={Math.round(heightCm)}
                      onChange={(e) => setHeightCm(clamp(Number(e.target.value) || 130, 130, 220))}
                      className="h-7 w-16 px-2 text-right text-xs"
                    />
                    <span className="text-xs text-[#6B655E]">cm</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-xs">
                    <Input
                      type="number"
                      min={4}
                      max={7}
                      value={feetPart}
                      onChange={(e) => {
                        const f = clamp(Number(e.target.value) || 4, 4, 7);
                        setHeightCm(clamp(inchesToCm(f * 12 + inchesPart), 130, 220));
                      }}
                      className="h-7 w-12 px-1.5 text-center text-xs"
                    />
                    <span>ft</span>
                    <Input
                      type="number"
                      min={0}
                      max={11}
                      value={inchesPart}
                      onChange={(e) => {
                        const i = clamp(Number(e.target.value) || 0, 0, 11);
                        setHeightCm(clamp(inchesToCm(feetPart * 12 + i), 130, 220));
                      }}
                      className="h-7 w-12 px-1.5 text-center text-xs"
                    />
                    <span>in</span>
                  </div>
                )}
              </div>
              {unitSystem === 'METRIC' ? (
                <Slider
                  min={130}
                  max={220}
                  step={1}
                  value={[heightCm]}
                  onValueChange={([v]) => setHeightCm(v)}
                />
              ) : (
                <Slider
                  min={51}
                  max={87}
                  step={1}
                  value={[totalInches]}
                  onValueChange={([v]) => setHeightCm(clamp(inchesToCm(v), 130, 220))}
                />
              )}
            </div>

            {/* Weight */}
            <div className="space-y-2 rounded-md border border-[#E4DFD7] bg-[#FFFFFF] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs font-medium text-[#121212]">Weight</Label>
                {unitSystem === 'METRIC' ? (
                  <div className="flex items-center gap-1.5">
                    <Input
                      type="number"
                      min={35}
                      max={180}
                      value={Math.round(weightKg)}
                      onChange={(e) => setWeightKg(clamp(Number(e.target.value) || 35, 35, 180))}
                      className="h-7 w-16 px-2 text-right text-xs"
                    />
                    <span className="text-xs text-[#6B655E]">kg</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <Input
                      type="number"
                      min={77}
                      max={397}
                      value={kgToLbs(weightKg)}
                      onChange={(e) =>
                        setWeightKg(clamp(lbsToKg(Number(e.target.value) || 77), 35, 180))
                      }
                      className="h-7 w-16 px-2 text-right text-xs"
                    />
                    <span className="text-xs text-[#6B655E]">lbs</span>
                  </div>
                )}
              </div>
              {unitSystem === 'METRIC' ? (
                <Slider
                  min={35}
                  max={160}
                  step={1}
                  value={[weightKg]}
                  onValueChange={([v]) => setWeightKg(v)}
                />
              ) : (
                <Slider
                  min={77}
                  max={352}
                  step={1}
                  value={[kgToLbs(weightKg)]}
                  onValueChange={([v]) => setWeightKg(clamp(lbsToKg(v), 35, 180))}
                />
              )}
            </div>

            {/* Chest, Waist, Hips, Shoulders */}
            {(
              [
                { label: 'Chest', value: chestCm, set: setChestCm, min: 65, max: 155 },
                { label: 'Waist', value: waistCm, set: setWaistCm, min: 50, max: 145 },
                { label: 'Hips', value: hipsCm, set: setHipsCm, min: 65, max: 165 },
                { label: 'Shoulders', value: shoulderCm, set: setShoulderCm, min: 30, max: 70 },
              ] as const
            ).map((field) => {
              const displayVal =
                unitSystem === 'METRIC' ? field.value : cmToInches(field.value);
              const displayMin =
                unitSystem === 'METRIC' ? field.min : cmToInches(field.min);
              const displayMax =
                unitSystem === 'METRIC' ? field.max : cmToInches(field.max);

              return (
                <div
                  key={field.label}
                  className="space-y-2 rounded-md border border-[#E4DFD7] bg-[#FFFFFF] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Label className="text-xs font-medium text-[#121212]">{field.label}</Label>
                    <div className="flex items-center gap-1.5">
                      <Input
                        type="number"
                        step="0.5"
                        min={displayMin}
                        max={displayMax}
                        value={displayVal}
                        onChange={(e) => {
                          const raw = Number(e.target.value) || displayMin;
                          const metric = unitSystem === 'METRIC' ? raw : inchesToCm(raw);
                          field.set(clamp(metric, field.min, field.max));
                        }}
                        className="h-7 w-16 px-2 text-right text-xs"
                      />
                      <span className="text-xs text-[#6B655E]">
                        {unitSystem === 'METRIC' ? 'cm' : 'in'}
                      </span>
                    </div>
                  </div>
                  <Slider
                    min={displayMin}
                    max={displayMax}
                    step={0.5}
                    value={[displayVal]}
                    onValueChange={([v]) => {
                      const metric = unitSystem === 'METRIC' ? v : inchesToCm(v);
                      field.set(clamp(metric, field.min, field.max));
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* Live Auto-Detected Anatomy & Size Preview */}
          <div className="grid grid-cols-2 divide-y divide-[#E4DFD7] rounded-md border border-[#E4DFD7] bg-[#FFFFFF] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-[#6B655E]">Detected Build</p>
              <p className="mt-1 font-serif text-lg font-semibold text-[#121212]">
                {anatomyPreview.build}
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-[#6B655E]">Silhouette</p>
              <p className="mt-1 font-serif text-lg font-semibold text-[#121212]">
                {anatomyPreview.shape.replace('_', ' ')}
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-[#6B655E]">Indian Size</p>
              <p className="mt-1 font-serif text-lg font-semibold text-[#B85D3B]">
                Size {anatomyPreview.indianSize}
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-[#6B655E]">BMI / Height</p>
              <p className="mt-1 font-serif text-lg font-semibold text-[#121212]">
                {anatomyPreview.bmi} &bull; {feetPart}&apos;{inchesPart}&quot;
              </p>
            </div>
          </div>

          {(!isEditMode || isPresetClone) && customQuotaFull && (
            <p className="rounded-md border border-[#C98585] bg-[#FDF5F5] px-4 py-2.5 text-xs font-medium text-[#8F2D2D]">
              Custom AI model quota ({quota?.customModelsUsed}/{quota?.customModelsLimit}) reached.
              Delete an existing custom model in &ldquo;My Models&rdquo; or upload a private photo.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E4DFD7] pt-5">
            {!isEditMode || isPresetClone ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(1)}
                className="gap-1.5"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Appearance
              </Button>
            ) : (
              <div />
            )}

            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={submitting || ((!isEditMode || isPresetClone) && customQuotaFull)}
                onClick={() => void handleSubmit()}
                className="gap-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {isEditMode && !isPresetClone ? 'Saving...' : 'Commissioning Model...'}
                  </>
                ) : isEditMode && !isPresetClone ? (
                  'Save Measurements'
                ) : isPresetClone ? (
                  'Clone as Custom Model'
                ) : (
                  'Generate My Model'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Dialog>
  );
}
