/**
 * Pure TypeScript anatomy, garment fit prediction, and undertone color harmony engine
 * for EraFit's AI Model Studio.
 */

export type ModelCategory = 'FEMALE' | 'MALE';
export type SkinUndertone = 'WARM' | 'NEUTRAL' | 'COOL';
export type BodyBuild = 'SLIM' | 'ATHLETIC' | 'AVERAGE' | 'BROAD' | 'CURVY' | 'PLUS';
export type BodyShape = 'RECTANGLE' | 'HOURGLASS' | 'PEAR' | 'INVERTED_TRIANGLE' | 'APPLE';
export type FitPreference = 'SLIM' | 'REGULAR' | 'OVERSIZED';
export type GarmentSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
export type FitEaseLabel = 'Snug' | 'Exact' | 'Comfortable' | 'Relaxed';

export interface AnatomyMeasurementsInput {
  heightCm: number;
  weightKg: number;
  chestCm: number;
  waistCm: number;
  hipsCm: number;
  shoulderCm: number;
  category?: ModelCategory;
  ethnicity?: string;
  ageBracket?: string;
  skinTone?: string;
  undertone?: SkinUndertone;
  hairColor?: string;
  hairStyle?: string;
  facialHair?: string | null;
  glasses?: string | null;
  extraNotes?: string | null;
}

export interface AnatomyProfileResult {
  bmi: number;
  ratios: {
    waistToHip: number;
    chestToWaist: number;
    shoulderToHip: number;
  };
  computedBuild: BodyBuild;
  computedBodyShape: BodyShape;
  promptSummary: string;
}

export interface ModelFitMeasurements {
  heightCm: number;
  chestCm: number;
  waistCm: number;
  hipsCm: number;
  shoulderCm: number;
}

export interface GarmentSizeSpec {
  chestCm?: number;
  waistCm?: number;
  hipsCm?: number;
  shoulderCm?: number;
  lengthCm?: number;
  headCircumferenceCm?: number;
  footLengthCm?: number;
  ukShoeSize?: number;
  indianWaistIn?: number;
}

export interface GarmentSizeChart {
  category?: string;
  gender?: string;
  fitType?: string;
  unit?: 'cm';
  sizes: Partial<Record<GarmentSize, GarmentSizeSpec>>;
}

export interface FitBreakdown {
  shoulder: FitEaseLabel;
  chest: FitEaseLabel;
  waist: FitEaseLabel;
  length: FitEaseLabel;
}

export interface FitPredictionResult {
  recommendedSize: GarmentSize;
  fitBreakdown: FitBreakdown;
}

export type ColorHarmonyInput =
  | SkinUndertone
  | string
  | string[]
  | {
      colorTemperature?: SkinUndertone | null;
      colorHex?: string | null;
      secondaryColorHex?: string | null;
      colorPalette?: string[];
    };

export interface ColorHarmonyResult {
  score: number;
  note: string;
  detectedTemperature: SkinUndertone;
}

const SIZE_ORDER: GarmentSize[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

function formatHeightFeetInches(heightCm: number): string {
  const totalInches = Math.round(heightCm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}'${inches}"`;
}

function buildLabelDescription(build: BodyBuild): string {
  switch (build) {
    case 'SLIM':
      return 'slender, lean frame';
    case 'ATHLETIC':
      return 'toned, athletic frame';
    case 'BROAD':
      return 'broad-shouldered, sturdy frame';
    case 'CURVY':
      return 'curvy, fuller-hipped silhouette';
    case 'PLUS':
      return 'full-figured plus silhouette';
    default:
      return 'balanced, proportional frame';
  }
}

function shapeLabelDescription(shape: BodyShape): string {
  switch (shape) {
    case 'HOURGLASS':
      return 'defined-waist hourglass proportions';
    case 'PEAR':
      return 'pear proportions with fuller lower silhouette';
    case 'INVERTED_TRIANGLE':
      return 'V-tapered upper torso';
    case 'APPLE':
      return 'softly rounded midsection';
    default:
      return 'balanced straight-line proportions';
  }
}

/**
 * Calculates BMI and anthropometric ratios to classify body build, body shape,
 * and compose a clean descriptive AI prompt summary.
 */
export function computeAnatomyProfile(
  measurements: AnatomyMeasurementsInput
): AnatomyProfileResult {
  const heightCm = Math.max(120, Math.min(220, measurements.heightCm));
  const weightKg = Math.max(35, Math.min(180, measurements.weightKg));
  const chestCm = Math.max(60, Math.min(160, measurements.chestCm));
  const waistCm = Math.max(45, Math.min(150, measurements.waistCm));
  const hipsCm = Math.max(65, Math.min(165, measurements.hipsCm));
  const shoulderCm = Math.max(30, Math.min(70, measurements.shoulderCm));
  const category: ModelCategory = measurements.category ?? 'FEMALE';

  const heightM = heightCm / 100;
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));
  const waistToHip = Number((waistCm / hipsCm).toFixed(3));
  const chestToWaist = Number((chestCm / waistCm).toFixed(3));
  const waistToChest = waistCm / chestCm;
  const shoulderBandApprox = shoulderCm * 2.15;
  const shoulderToHip = Number((shoulderBandApprox / hipsCm).toFixed(3));
  const bustHipDiffRatio = Math.abs(chestCm - hipsCm) / Math.max(chestCm, hipsCm);

  let computedBuild: BodyBuild = 'AVERAGE';
  if (
    bmi >= 29.0 ||
    (category === 'FEMALE' && waistCm >= 98) ||
    (category === 'MALE' && waistCm >= 104)
  ) {
    computedBuild = 'PLUS';
  } else if (
    category === 'FEMALE' &&
    ((bmi >= 23.5 && hipsCm - waistCm >= 20) || (waistToHip <= 0.76 && hipsCm >= 98))
  ) {
    computedBuild = 'CURVY';
  } else if (bmi < 19.8) {
    computedBuild = 'SLIM';
  } else if (
    (shoulderCm >= 47 && (bmi >= 24.5 || chestCm >= 106)) ||
    (bmi >= 25.5 && chestToWaist >= 1.15)
  ) {
    computedBuild = 'BROAD';
  } else if (
    category === 'MALE'
      ? bmi < 25.5 && chestToWaist >= 1.2
      : bmi <= 23.2 && shoulderCm >= 39 && waistToHip <= 0.78
  ) {
    computedBuild = 'ATHLETIC';
  }

  let computedBodyShape: BodyShape = 'RECTANGLE';
  if (waistToHip >= 0.87 && waistToChest >= 0.88) {
    computedBodyShape = 'APPLE';
  } else if (waistToHip <= 0.76 && waistToChest <= 0.79 && bustHipDiffRatio <= 0.08) {
    computedBodyShape = 'HOURGLASS';
  } else if (hipsCm - chestCm >= 5 || (shoulderBandApprox < hipsCm * 0.92 && waistToHip <= 0.83)) {
    computedBodyShape = 'PEAR';
  } else if (
    (shoulderBandApprox > hipsCm * 1.03 || chestCm - hipsCm >= 6) &&
    waistToChest <= 0.88
  ) {
    computedBodyShape = 'INVERTED_TRIANGLE';
  }

  const genderNoun = category === 'MALE' ? 'man' : 'woman';
  const age = (measurements.ageBracket || '20s').trim();
  const ethnicity = (measurements.ethnicity || 'Indian').trim();
  const skinTone = (measurements.skinTone || 'medium wheatish').trim().toLowerCase();
  const undertone = (measurements.undertone || 'WARM').toLowerCase();
  const hairColor = (measurements.hairColor || 'natural black').trim().toLowerCase();
  const hairStyle = (measurements.hairStyle || 'classic textured').trim().toLowerCase();

  const parts: string[] = [
    `${age} ${ethnicity} ${genderNoun} (${formatHeightFeetInches(heightCm)}, ${Math.round(heightCm)}cm)`,
    `${buildLabelDescription(computedBuild)} with ${shapeLabelDescription(computedBodyShape)}`,
    `${skinTone} skin with ${undertone} undertone`,
    `${hairColor} ${hairStyle} hair`,
  ];

  if (measurements.facialHair && measurements.facialHair.toLowerCase() !== 'none') {
    parts.push(measurements.facialHair.trim().toLowerCase());
  }
  if (measurements.glasses && measurements.glasses.toLowerCase() !== 'none') {
    parts.push(`wearing ${measurements.glasses.trim().toLowerCase()}`);
  }
  if (measurements.extraNotes && measurements.extraNotes.trim().length > 0) {
    parts.push(measurements.extraNotes.trim().slice(0, 200));
  }

  return {
    bmi,
    ratios: { waistToHip, chestToWaist, shoulderToHip },
    computedBuild,
    computedBodyShape,
    promptSummary: parts.join(', '),
  };
}

function normalizeChart(
  chartInput: GarmentSizeChart | Partial<Record<GarmentSize, GarmentSizeSpec>> | null | undefined
): GarmentSizeChart {
  if (!chartInput || typeof chartInput !== 'object') {
    return { sizes: {} };
  }
  if ('sizes' in chartInput && chartInput.sizes && typeof chartInput.sizes === 'object') {
    return chartInput as GarmentSizeChart;
  }
  return { sizes: chartInput as Partial<Record<GarmentSize, GarmentSizeSpec>> };
}

function classifyCircumferenceEase(deltaCm: number, snugCut = 1.0, exactCut = 4.0, comfortCut = 9.5): FitEaseLabel {
  if (deltaCm < snugCut) return 'Snug';
  if (deltaCm < exactCut) return 'Exact';
  if (deltaCm < comfortCut) return 'Comfortable';
  return 'Relaxed';
}

function classifyLengthEase(
  garmentLengthCm: number | undefined,
  idealLengthCm: number
): FitEaseLabel {
  if (garmentLengthCm === undefined) return 'Comfortable';
  const diff = garmentLengthCm - idealLengthCm;
  if (diff < -2.5) return 'Snug';
  if (diff <= 2.2) return 'Exact';
  if (diff <= 6.0) return 'Comfortable';
  return 'Relaxed';
}

/**
 * Evaluates a garment's Indian size chart against a FashionModel's measurements and
 * fit preference, returning an optimal XS-XXL recommendation and zone ease breakdown.
 */
export function calculateFitPrediction(
  modelMeasurements: ModelFitMeasurements,
  garmentSizeChart: GarmentSizeChart | Partial<Record<GarmentSize, GarmentSizeSpec>> | null | undefined,
  fitPreference: FitPreference = 'REGULAR'
): FitPredictionResult {
  const chart = normalizeChart(garmentSizeChart);
  const category = (chart.category || 'Top').toLowerCase();

  const easeTarget =
    fitPreference === 'SLIM'
      ? { chest: 2.5, waist: 1.5, hips: 2.5, shoulder: 0.5 }
      : fitPreference === 'OVERSIZED'
      ? { chest: 12.0, waist: 8.5, hips: 9.0, shoulder: 4.0 }
      : { chest: 6.5, waist: 4.0, hips: 5.5, shoulder: 1.8 };

  const availableSizes = SIZE_ORDER.filter((size) => Boolean(chart.sizes[size]));
  if (availableSizes.length === 0) {
    return {
      recommendedSize: 'M',
      fitBreakdown: {
        shoulder: fitPreference === 'OVERSIZED' ? 'Relaxed' : 'Comfortable',
        chest: fitPreference === 'SLIM' ? 'Exact' : 'Comfortable',
        waist: fitPreference === 'SLIM' ? 'Exact' : 'Comfortable',
        length: 'Exact',
      },
    };
  }

  let bestSize: GarmentSize = availableSizes[0];
  let bestScore = Number.POSITIVE_INFINITY;

  for (const size of availableSizes) {
    const spec = chart.sizes[size];
    if (!spec) continue;

    let penalty = 0;

    if (spec.chestCm !== undefined) {
      const target = modelMeasurements.chestCm + easeTarget.chest;
      const diff = spec.chestCm - target;
      const actualEase = spec.chestCm - modelMeasurements.chestCm;
      penalty += diff * diff * 1.4;
      if (actualEase < 0) penalty += 220 + Math.abs(actualEase) * 45;
    }

    if (spec.waistCm !== undefined) {
      const target = modelMeasurements.waistCm + easeTarget.waist;
      const diff = spec.waistCm - target;
      const actualEase = spec.waistCm - modelMeasurements.waistCm;
      const weight = category === 'bottom' ? 1.8 : 0.9;
      penalty += diff * diff * weight;
      if (actualEase < -1) penalty += 260 + Math.abs(actualEase) * 50;
    }

    if (spec.hipsCm !== undefined) {
      const target = modelMeasurements.hipsCm + easeTarget.hips;
      const diff = spec.hipsCm - target;
      const actualEase = spec.hipsCm - modelMeasurements.hipsCm;
      const weight = category === 'bottom' ? 1.5 : 0.5;
      penalty += diff * diff * weight;
      if (actualEase < -1) penalty += 200 + Math.abs(actualEase) * 40;
    }

    if (spec.shoulderCm !== undefined) {
      const target = modelMeasurements.shoulderCm + easeTarget.shoulder;
      const diff = spec.shoulderCm - target;
      const actualEase = spec.shoulderCm - modelMeasurements.shoulderCm;
      penalty += diff * diff * 1.7;
      if (actualEase < -1.2) penalty += 180 + Math.abs(actualEase) * 35;
    }

    // Accessory / footwear stature fallback scoring
    if (
      spec.chestCm === undefined &&
      spec.waistCm === undefined &&
      (spec.footLengthCm !== undefined || spec.headCircumferenceCm !== undefined)
    ) {
      const statureRatio = Math.max(0, Math.min(1, (modelMeasurements.heightCm - 152) / 36));
      const estimatedIndex = statureRatio * (availableSizes.length - 1);
      const idx = availableSizes.indexOf(size);
      penalty += Math.abs(idx - estimatedIndex) * 50;
    }

    if (penalty < bestScore) {
      bestScore = penalty;
      bestSize = size;
    }
  }

  const chosen = chart.sizes[bestSize] || {};
  const idealLengthCm =
    category === 'bottom'
      ? modelMeasurements.heightCm * 0.585
      : category === 'outerwear'
      ? modelMeasurements.heightCm * 0.405
      : modelMeasurements.heightCm * 0.385;

  const shoulderLabel: FitEaseLabel =
    chosen.shoulderCm !== undefined
      ? classifyCircumferenceEase(chosen.shoulderCm - modelMeasurements.shoulderCm, 0.2, 2.0, 4.2)
      : 'Exact';

  const chestLabel: FitEaseLabel =
    chosen.chestCm !== undefined
      ? classifyCircumferenceEase(chosen.chestCm - modelMeasurements.chestCm, 1.5, 4.5, 10.5)
      : category === 'bottom' && chosen.hipsCm !== undefined
      ? classifyCircumferenceEase(chosen.hipsCm - modelMeasurements.hipsCm, 1.5, 4.5, 9.5)
      : 'Comfortable';

  const waistLabel: FitEaseLabel =
    chosen.waistCm !== undefined
      ? classifyCircumferenceEase(chosen.waistCm - modelMeasurements.waistCm, 0.8, 3.8, 8.5)
      : 'Comfortable';

  const lengthLabel: FitEaseLabel =
    category === 'hat' || category === 'socks' || category === 'shoes'
      ? 'Exact'
      : classifyLengthEase(chosen.lengthCm, idealLengthCm);

  return {
    recommendedSize: bestSize,
    fitBreakdown: {
      shoulder: shoulderLabel,
      chest: chestLabel,
      waist: waistLabel,
      length: lengthLabel,
    },
  };
}

function parseHexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.trim().replace(/^#/, '');
  if (cleaned.length !== 3 && cleaned.length !== 6) return null;
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  const intVal = Number.parseInt(full, 16);
  if (Number.isNaN(intVal)) return null;
  return {
    r: (intVal >> 16) & 255,
    g: (intVal >> 8) & 255,
    b: intVal & 255,
  };
}

function classifySingleHex(hex: string): SkinUndertone {
  const rgb = parseHexToRgb(hex);
  if (!rgb) return 'NEUTRAL';

  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));

  // Monochrome creams, charcoals, blacks, and whites read neutral
  if (s < 0.16) return 'NEUTRAL';

  let hue = 0;
  if (delta > 0) {
    if (max === r) hue = ((g - b) / delta) % 6;
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
    hue = Math.round(hue * 60);
    if (hue < 0) hue += 360;
  }

  // Reds, oranges, terracottas, mustards, warm olives
  if (hue <= 72 || hue >= 332) return 'WARM';
  // Blues, indigos, teals, magentas, violets
  if (hue >= 150 && hue <= 325) return 'COOL';
  return 'NEUTRAL';
}

/**
 * Infers a dominant color temperature (WARM, NEUTRAL, COOL) from one or more hex swatches.
 */
export function inferColorTemperature(hexColors: string | string[]): SkinUndertone {
  const list = Array.isArray(hexColors) ? hexColors : [hexColors];
  let warmScore = 0;
  let coolScore = 0;
  let neutralCount = 0;

  list.forEach((hex, idx) => {
    const weight = idx === 0 ? 2 : 1;
    const tone = classifySingleHex(hex);
    if (tone === 'WARM') warmScore += weight;
    else if (tone === 'COOL') coolScore += weight;
    else neutralCount += weight;
  });

  if (warmScore === 0 && coolScore === 0 && neutralCount > 0) return 'NEUTRAL';
  if (Math.abs(warmScore - coolScore) <= 0.5 && neutralCount >= Math.max(warmScore, coolScore)) {
    return 'NEUTRAL';
  }
  if (warmScore > coolScore) return 'WARM';
  if (coolScore > warmScore) return 'COOL';
  return 'NEUTRAL';
}

/**
 * Scores color harmony (1-100) between a model's skin undertone and a garment/era palette
 * and generates a 1-sentence stylist rationale.
 */
export function calculateColorHarmony(
  modelUndertone: SkinUndertone,
  eraColorPaletteOrTemp: ColorHarmonyInput
): ColorHarmonyResult {
  let detectedTemperature: SkinUndertone = 'NEUTRAL';
  let hasNeutralAnchor = false;

  if (
    eraColorPaletteOrTemp === 'WARM' ||
    eraColorPaletteOrTemp === 'NEUTRAL' ||
    eraColorPaletteOrTemp === 'COOL'
  ) {
    detectedTemperature = eraColorPaletteOrTemp;
  } else if (typeof eraColorPaletteOrTemp === 'string') {
    detectedTemperature = inferColorTemperature(eraColorPaletteOrTemp);
  } else if (Array.isArray(eraColorPaletteOrTemp)) {
    detectedTemperature = inferColorTemperature(eraColorPaletteOrTemp);
    hasNeutralAnchor = eraColorPaletteOrTemp.some((h) => classifySingleHex(h) === 'NEUTRAL');
  } else if (eraColorPaletteOrTemp && typeof eraColorPaletteOrTemp === 'object') {
    if (eraColorPaletteOrTemp.colorTemperature) {
      detectedTemperature = eraColorPaletteOrTemp.colorTemperature;
    } else {
      const palette = [
        ...(eraColorPaletteOrTemp.colorHex ? [eraColorPaletteOrTemp.colorHex] : []),
        ...(eraColorPaletteOrTemp.secondaryColorHex
          ? [eraColorPaletteOrTemp.secondaryColorHex]
          : []),
        ...(eraColorPaletteOrTemp.colorPalette || []),
      ];
      detectedTemperature = palette.length > 0 ? inferColorTemperature(palette) : 'NEUTRAL';
      hasNeutralAnchor = palette.some((h) => classifySingleHex(h) === 'NEUTRAL');
    }
  }

  let score: number;
  let note: string;

  if (modelUndertone === detectedTemperature) {
    if (modelUndertone === 'WARM') {
      score = 94;
      note =
        'Rich warm-toned shades mirror golden undertones, giving your complexion an effortless, sunlit glow.';
    } else if (modelUndertone === 'COOL') {
      score = 93;
      note =
        'Crisp cool hues elevate pink and blue-based undertones cleanly for a sharp, high-contrast finish.';
    } else {
      score = 91;
      note =
        'Balanced architectural neutrals echo your neutral undertone for a refined, cohesive tonal look.';
    }
  } else if (modelUndertone === 'NEUTRAL') {
    score = 88;
    note = `Your neutral undertone carries ${detectedTemperature.toLowerCase()} palette tones smoothly without washing out or clashing.`;
  } else if (detectedTemperature === 'NEUTRAL') {
    score = 86;
    note = `Timeless neutral tones act as a clean canvas that lets your ${modelUndertone.toLowerCase()} undertone stay balanced.`;
  } else {
    score = hasNeutralAnchor ? 74 : 67;
    note =
      modelUndertone === 'WARM'
        ? 'Cool shades create bold editorial contrast against warm skin—ground the look with warm shoes or tan accents.'
        : 'Earthy warm shades pop vividly against cool undertones—anchor near the face with crisp neutral or silver layering.';
  }

  return {
    score: Math.max(1, Math.min(100, score)),
    note,
    detectedTemperature,
  };
}

/**
 * Generates realistic Indian XS-XXL garment size charts matched by category, gender, and silhouette.
 */
export function buildIndianSizeChart(
  category: string,
  gender: string,
  styleVariant: string
): GarmentSizeChart {
  const cat = category.toLowerCase();
  const isFemale = gender.toLowerCase() === 'female';
  const variant = styleVariant.toLowerCase();
  const isRelaxedCut =
    variant.includes('flannel') ||
    variant.includes('trucker') ||
    variant.includes('overshirt') ||
    variant.includes('cargo') ||
    variant.includes('palazzo') ||
    variant.includes('loose') ||
    variant.includes('hoodie') ||
    variant.includes('peasant');

  const isCropped = variant.includes('baby-tee') || variant.includes('cropped');
  const easeBonus = isRelaxedCut ? 3 : 0;

  if (cat === 'top' || cat === 'outerwear') {
    const outerBonus = cat === 'outerwear' ? 4 : 0;
    const baseChest = isFemale ? [82, 87, 92, 97, 103, 109] : [92, 97, 102, 108, 114, 120];
    const baseWaist = isFemale ? [68, 73, 78, 84, 90, 96] : [78, 83, 88, 94, 100, 106];
    const baseShoulder = isFemale ? [35, 36.5, 38, 40, 42, 44] : [41.5, 43, 45, 47, 49, 51];
    const baseLen = isFemale
      ? isCropped
        ? [46, 48, 50, 52, 54, 56]
        : [58, 60, 62, 64, 66, 68]
      : [67, 69, 71, 73, 75, 77];

    const sizes: Partial<Record<GarmentSize, GarmentSizeSpec>> = {};
    SIZE_ORDER.forEach((sz, idx) => {
      sizes[sz] = {
        chestCm: baseChest[idx] + easeBonus + outerBonus,
        waistCm: baseWaist[idx] + easeBonus + outerBonus,
        shoulderCm: Number((baseShoulder[idx] + (cat === 'outerwear' ? 1.5 : 0)).toFixed(1)),
        lengthCm: baseLen[idx] + (cat === 'outerwear' ? 2 : 0),
      };
    });
    return {
      category,
      gender,
      fitType: isRelaxedCut ? 'Relaxed' : 'Regular',
      unit: 'cm',
      sizes,
    };
  }

  if (cat === 'bottom') {
    const baseWaist = isFemale ? [64, 69, 74, 80, 86, 92] : [72, 77, 82, 88, 94, 100];
    const baseHips = isFemale ? [88, 93, 98, 104, 110, 116] : [90, 95, 100, 106, 112, 118];
    const baseLen = isFemale ? [96, 98, 100, 101, 102, 103] : [98, 100, 102, 104, 105, 106];

    const sizes: Partial<Record<GarmentSize, GarmentSizeSpec>> = {};
    SIZE_ORDER.forEach((sz, idx) => {
      const waistCm = baseWaist[idx] + (isRelaxedCut ? 2 : 0);
      sizes[sz] = {
        waistCm,
        hipsCm: baseHips[idx] + easeBonus * 2,
        lengthCm: baseLen[idx],
        indianWaistIn: Math.round(waistCm / 2.54),
      };
    });
    return {
      category,
      gender,
      fitType: isRelaxedCut ? 'Wide / Relaxed' : 'Tailored',
      unit: 'cm',
      sizes,
    };
  }

  if (cat === 'shoes') {
    const footCm = isFemale ? [22.5, 23.5, 24.5, 25.5, 26.5, 27.5] : [24.5, 25.5, 26.5, 27.5, 28.5, 29.5];
    const ukSizes = isFemale ? [4, 5, 6, 7, 8, 9] : [6, 7, 8, 9, 10, 11];
    const sizes: Partial<Record<GarmentSize, GarmentSizeSpec>> = {};
    SIZE_ORDER.forEach((sz, idx) => {
      sizes[sz] = { footLengthCm: footCm[idx], ukShoeSize: ukSizes[idx] };
    });
    return { category, gender, fitType: 'Standard UK/India', unit: 'cm', sizes };
  }

  if (cat === 'hat') {
    const heads = [54.5, 56, 57.5, 59, 60.5, 61.5];
    const sizes: Partial<Record<GarmentSize, GarmentSizeSpec>> = {};
    SIZE_ORDER.forEach((sz, idx) => {
      sizes[sz] = { headCircumferenceCm: heads[idx] };
    });
    return { category, gender, fitType: 'Structured Crown', unit: 'cm', sizes };
  }

  // Socks
  const sockFoot = [22, 23.5, 25, 26.5, 28, 29.5];
  const sizes: Partial<Record<GarmentSize, GarmentSizeSpec>> = {};
  SIZE_ORDER.forEach((sz, idx) => {
    sizes[sz] = { footLengthCm: sockFoot[idx] };
  });
  return { category, gender, fitType: 'Stretch Knit', unit: 'cm', sizes };
}
