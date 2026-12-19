import crypto from 'crypto';
import { env } from '../config/env';
import { AppError } from '../db/defaults';
import {
  BodyBuild,
  BodyShape,
  FitPreference,
  GarmentSize,
  ModelCategory,
  SkinUndertone,
} from '../utils/fitEngine';

export type StudioAiProviderName = 'mock' | 'fal' | 'tryoncloud';
export type StylingOptionType = 'DEFAULT' | 'TUCKED' | 'UNTUCKED' | 'SLEEVES_ROLLED';
export type TryOnSceneType =
  | 'STUDIO'
  | 'COLLEGE_DAYLIGHT'
  | 'CORPORATE_OFFICE'
  | 'EVENING_DATE'
  | 'FESTIVE_LIGHTS';

export interface CustomModelGenerationInput {
  name: string;
  category: ModelCategory;
  ethnicity: string;
  ageBracket: string;
  skinTone: string;
  undertone: SkinUndertone;
  hairColor: string;
  hairStyle: string;
  facialHair?: string | null;
  glasses?: string | null;
  extraNotes?: string | null;
  heightCm: number;
  weightKg: number;
  chestCm: number;
  waistCm: number;
  hipsCm: number;
  shoulderCm: number;
  computedBuild: BodyBuild;
  computedBodyShape: BodyShape;
}

export interface GeneratedModelAsset {
  providerName: StudioAiProviderName;
  providerJobId: string;
  baseImageUrl: string;
  turnaroundImageUrl: string | null;
  storagePath: string | null;
}

export interface VirtualTryOnOptions {
  modelName: string;
  category: ModelCategory;
  eraSlug: string;
  garmentNames: string[];
  fitPreference: FitPreference;
  stylingOption: StylingOptionType;
  scene: TryOnSceneType;
  recommendedSize: GarmentSize;
  outfitSignature: string;
}

export interface VirtualTryOnAsset {
  providerName: StudioAiProviderName;
  providerJobId: string;
  status: 'COMPLETED' | 'PROCESSING' | 'FAILED';
  resultImageUrl: string | null;
  storagePath: string | null;
  errorMessage?: string | null;
}

export interface AiStudioProvider {
  readonly name: StudioAiProviderName;
  generateCustomModel(
    modelInput: CustomModelGenerationInput,
    promptSummary: string
  ): Promise<GeneratedModelAsset>;
  runVirtualTryOn(
    modelImageUrl: string | null | undefined,
    garmentImageUrls: string[],
    options: VirtualTryOnOptions
  ): Promise<VirtualTryOnAsset>;
}

const SCENE_BG_COLORS: Record<TryOnSceneType, { bg: string; fg: string }> = {
  STUDIO: { bg: '130F26', fg: 'F8FAFC' },
  COLLEGE_DAYLIGHT: { bg: '1D2D44', fg: 'FDE68A' },
  CORPORATE_OFFICE: { bg: '0F172A', fg: 'CBD5E1' },
  EVENING_DATE: { bg: '24112B', fg: 'F9A8D4' },
  FESTIVE_LIGHTS: { bg: '26140D', fg: 'FCD34D' },
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Zero-cost deterministic mock provider simulating studio portrait and virtual try-on
 * generation with a ~1.5s latency window for end-to-end UI development.
 */
class MockAiStudioProvider implements AiStudioProvider {
  readonly name: StudioAiProviderName = 'mock';

  async generateCustomModel(
    modelInput: CustomModelGenerationInput,
    promptSummary: string
  ): Promise<GeneratedModelAsset> {
    await sleep(1500);

    const jobId = `mock-model-${crypto.randomBytes(5).toString('hex')}`;
    const palette =
      modelInput.undertone === 'WARM'
        ? { bg: '211417', fg: 'FCD34D' }
        : modelInput.undertone === 'COOL'
        ? { bg: '19162B', fg: 'C4B5FD' }
        : { bg: '171B2E', fg: '5EEAD4' };

    const headline = `${modelInput.name} • ${Math.round(modelInput.heightCm)}cm ${modelInput.computedBuild}`;
    const subline = encodeURIComponent(promptSummary.slice(0, 72));
    const baseImageUrl = `https://placehold.co/768x1024/${palette.bg}/${palette.fg}.png?text=${encodeURIComponent(headline)}`;
    const turnaroundImageUrl = `https://placehold.co/1024x768/${palette.bg}/${palette.fg}.png?text=${encodeURIComponent(`${modelInput.name} Turnaround`)}&summary=${subline}`;

    return {
      providerName: 'mock',
      providerJobId: jobId,
      baseImageUrl,
      turnaroundImageUrl,
      storagePath: null,
    };
  }

  async runVirtualTryOn(
    _modelImageUrl: string | null | undefined,
    _garmentImageUrls: string[],
    options: VirtualTryOnOptions
  ): Promise<VirtualTryOnAsset> {
    await sleep(1500);

    const jobId = `mock-tryon-${crypto.randomBytes(5).toString('hex')}`;
    const theme = SCENE_BG_COLORS[options.scene] || SCENE_BG_COLORS.STUDIO;
    const summaryText = [
      `EraFit ${options.eraSlug.toUpperCase()}`,
      `${options.modelName} (${options.recommendedSize} ${options.fitPreference})`,
      `${options.scene.replace(/_/g, ' ')}`,
      options.garmentNames.slice(0, 2).join(' + '),
    ]
      .filter(Boolean)
      .join(' • ');

    const resultImageUrl = `https://placehold.co/768x1024/${theme.bg}/${theme.fg}.png?text=${encodeURIComponent(summaryText)}`;

    return {
      providerName: 'mock',
      providerJobId: jobId,
      status: 'COMPLETED',
      resultImageUrl,
      storagePath: null,
      errorMessage: null,
    };
  }
}

/**
 * Stub adapter for fal.ai (e.g., Flux portrait / FASHN / IDM-VTON endpoints).
 * Supply FAL_KEY and STUDIO_AI_PROVIDER=fal in backend/.env to enable live inference.
 */
class FalAiStudioProvider implements AiStudioProvider {
  readonly name: StudioAiProviderName = 'fal';

  private assertConfigured(): string {
    if (!env.falKey) {
      throw new AppError(
        503,
        'STUDIO_PROVIDER_NOT_CONFIGURED',
        'FAL_KEY is not configured in backend/.env. Set STUDIO_AI_PROVIDER=mock for offline testing or add FAL_KEY.'
      );
    }
    return env.falKey;
  }

  async generateCustomModel(
    _modelInput: CustomModelGenerationInput,
    _promptSummary: string
  ): Promise<GeneratedModelAsset> {
    this.assertConfigured();
    // TODO: Wire live fal.ai REST/queue endpoint using FAL_KEY:
    //   POST https://queue.fal.run/fal-ai/flux/dev
    //   Headers: { Authorization: `Key ${apiKey}`, 'Content-Type': 'application/json' }
    //   Body: {
    //     prompt: `Full-body fashion studio portrait facing camera, neutral gray backdrop, ${promptSummary}`,
    //     image_size: 'portrait_4_3',
    //     num_images: 1
    //   }
    throw new AppError(
      501,
      'STUDIO_PROVIDER_STUB',
      'Fal.ai live generation adapter stub is ready; connect queue.fal.run response mapping with FAL_KEY.'
    );
  }

  async runVirtualTryOn(
    _modelImageUrl: string | null | undefined,
    _garmentImageUrls: string[],
    _options: VirtualTryOnOptions
  ): Promise<VirtualTryOnAsset> {
    this.assertConfigured();
    // TODO: Wire live fal.ai VTON endpoint (e.g., fal-ai/fashn/tryon/v1.5 or fal-ai/idm-vton):
    //   POST https://queue.fal.run/fal-ai/fashn/tryon/v1.5
    //   Headers: { Authorization: `Key ${apiKey}`, 'Content-Type': 'application/json' }
    //   Body: { model_image: modelImageUrl, garment_image: garmentImageUrls[0], category: 'auto' }
    throw new AppError(
      501,
      'STUDIO_PROVIDER_STUB',
      'Fal.ai live virtual try-on adapter stub is ready; connect FASHN/IDM-VTON mapping with FAL_KEY.'
    );
  }
}

/**
 * Stub adapter for TryOnCloud / FASHN Cloud virtual try-on APIs.
 * Supply TRYONCLOUD_API_KEY and STUDIO_AI_PROVIDER=tryoncloud in backend/.env to enable.
 */
class TryOnCloudStudioProvider implements AiStudioProvider {
  readonly name: StudioAiProviderName = 'tryoncloud';

  private assertConfigured(): string {
    if (!env.tryonCloudApiKey) {
      throw new AppError(
        503,
        'STUDIO_PROVIDER_NOT_CONFIGURED',
        'TRYONCLOUD_API_KEY is not configured in backend/.env. Set STUDIO_AI_PROVIDER=mock for offline testing or add TRYONCLOUD_API_KEY.'
      );
    }
    return env.tryonCloudApiKey;
  }

  async generateCustomModel(
    _modelInput: CustomModelGenerationInput,
    _promptSummary: string
  ): Promise<GeneratedModelAsset> {
    this.assertConfigured();
    // TODO: Wire TryOnCloud model generation endpoint using TRYONCLOUD_API_KEY:
    //   POST https://api.tryoncloud.com/v1/models/generate
    //   Headers: { Authorization: `Bearer ${apiKey}` }
    throw new AppError(
      501,
      'STUDIO_PROVIDER_STUB',
      'TryOnCloud live model generation adapter stub is ready; add TRYONCLOUD_API_KEY & HTTP call.'
    );
  }

  async runVirtualTryOn(
    _modelImageUrl: string | null | undefined,
    _garmentImageUrls: string[],
    _options: VirtualTryOnOptions
  ): Promise<VirtualTryOnAsset> {
    this.assertConfigured();
    // TODO: Wire TryOnCloud virtual try-on inference & job polling:
    //   POST https://api.tryoncloud.com/v1/try-on
    //   Headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }
    //   Body: { modelImageUrl, garmentImageUrls, fitPreference: options.fitPreference, scene: options.scene }
    throw new AppError(
      501,
      'STUDIO_PROVIDER_STUB',
      'TryOnCloud live virtual try-on adapter stub is ready; connect TRYONCLOUD_API_KEY inference.'
    );
  }
}

export function getAiStudioProvider(): AiStudioProvider {
  switch (env.studioAiProvider) {
    case 'fal':
      return new FalAiStudioProvider();
    case 'tryoncloud':
      return new TryOnCloudStudioProvider();
    case 'mock':
    default:
      return new MockAiStudioProvider();
  }
}
