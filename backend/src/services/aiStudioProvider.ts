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
import { uploadModelPhoto } from './storageService';

export type StudioAiProviderName =
  | 'mock'
  | 'pollinations'
  | 'pollinations-edit-v2'
  | 'fal'
  | 'tryoncloud';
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

export interface VirtualTryOnGarmentDetail {
  name: string;
  category: string;
  colorHex: string;
  fabric: string;
  styleVariant: string;
}

export interface VirtualTryOnOptions {
  userId?: string;
  modelName: string;
  category: ModelCategory;
  eraSlug: string;
  garmentNames: string[];
  garmentDetails?: VirtualTryOnGarmentDetail[];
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

const VERIFIED_MOCK_PORTRAITS: Record<ModelCategory, string[]> = {
  FEMALE: [
    'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=768&h=1024&q=85',
    'https://images.pexels.com/photos/12579925/pexels-photo-12579925.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=768&h=1024&q=85',
    'https://images.pexels.com/photos/3527049/pexels-photo-3527049.jpeg?auto=compress&cs=tinysrgb&w=800',
  ],
  MALE: [
    'https://images.unsplash.com/photo-1551706872-893907c44a3e?auto=format&fit=crop&w=768&h=1024&q=85',
    'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=768&h=1024&q=85',
    'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=768&h=1024&q=85',
    'https://images.unsplash.com/photo-1781106785847-9402eb0f3ab9?auto=format&fit=crop&w=768&h=1024&q=85',
  ],
};

function pickRealMockPortrait(category: ModelCategory, seedKey: string): string {
  const pool = VERIFIED_MOCK_PORTRAITS[category] || VERIFIED_MOCK_PORTRAITS.FEMALE;
  let hash = 0;
  for (let i = 0; i < seedKey.length; i += 1) {
    hash = (hash * 31 + seedKey.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length];
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function describeColorHex(hex: string): string {
  const cleaned = hex.trim().replace('#', '');
  if (cleaned.length !== 6) return hex;
  const r = Number.parseInt(cleaned.slice(0, 2), 16);
  const g = Number.parseInt(cleaned.slice(2, 4), 16);
  const b = Number.parseInt(cleaned.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return hex;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 510;
  const s = max === min ? 0 : (max - min) / (255 - Math.abs(max + min - 255));

  if (l < 0.16) return 'deep charcoal black';
  if (l > 0.9 && s < 0.25) return 'ivory cream white';
  if (s < 0.15) return l > 0.55 ? 'light neutral grey' : 'slate grey';

  let hue = 0;
  if (max === r) hue = ((g - b) / (max - min)) % 6;
  else if (max === g) hue = (b - r) / (max - min) + 2;
  else hue = (r - g) / (max - min) + 4;
  hue = Math.round(hue * 60);
  if (hue < 0) hue += 360;

  if (hue < 20 || hue >= 340) return l < 0.35 ? 'burgundy crimson' : 'warm rust red';
  if (hue < 48) return l < 0.35 ? 'chestnut brown' : 'mustard amber';
  if (hue < 70) return 'golden ochre';
  if (hue < 155) return l < 0.32 ? 'deep forest green' : 'olive green';
  if (hue < 195) return 'teal turquoise';
  if (hue < 255) return l < 0.35 ? 'indigo navy' : 'cobalt blue';
  if (hue < 305) return 'violet purple';
  return 'magenta rose pink';
}

function buildSurgicalTryOnPrompt(options: VirtualTryOnOptions): string {
  const pronoun = options.category === 'MALE' ? 'his' : 'her';

  const garmentDescriptions =
    options.garmentDetails && options.garmentDetails.length > 0
      ? options.garmentDetails.map(
          (g) =>
            `${describeColorHex(g.colorHex)} ${g.name} (${g.fabric}, ${g.styleVariant.replace(
              /-/g,
              ' '
            )} ${g.category.toLowerCase()})`
        )
      : options.garmentNames;

  const sceneClause =
    options.scene !== 'STUDIO'
      ? ` Gently adjust lighting and backdrop to match a ${options.scene
          .replace(/_/g, ' ')
          .toLowerCase()} setting while keeping the person's exact identity and framing untouched.`
      : '';

  return [
    "Keep the exact same person from the input image—identical face, facial features, expression, hair, skin tone, body proportions, and pose.",
    `Change ONLY ${pronoun} clothing to wear: ${garmentDescriptions.join(', ')}, styled as ${options.fitPreference.toLowerCase()} fit and ${options.stylingOption
      .replace(/_/g, ' ')
      .toLowerCase()} styling.`,
    sceneClause.trim(),
    'Photorealistic fashion photography, preserve the exact identity of the subject.',
  ]
    .filter(Boolean)
    .join(' ');
}

/**
 * Zero-cost mock provider returning real high-resolution portrait URLs so the
 * entire AI Model Studio flow works smoothly without paid API keys.
 */
class MockAiStudioProvider implements AiStudioProvider {
  readonly name: StudioAiProviderName = 'mock';

  async generateCustomModel(
    modelInput: CustomModelGenerationInput,
    _promptSummary: string
  ): Promise<GeneratedModelAsset> {
    await sleep(1200);

    const jobId = `mock-model-${crypto.randomBytes(5).toString('hex')}`;
    const portraitUrl = pickRealMockPortrait(
      modelInput.category,
      `${modelInput.name}-${modelInput.undertone}`
    );

    return {
      providerName: 'mock',
      providerJobId: jobId,
      baseImageUrl: portraitUrl,
      turnaroundImageUrl: portraitUrl,
      storagePath: null,
    };
  }

  async runVirtualTryOn(
    modelImageUrl: string | null | undefined,
    _garmentImageUrls: string[],
    options: VirtualTryOnOptions
  ): Promise<VirtualTryOnAsset> {
    await sleep(1200);

    const jobId = `mock-tryon-${crypto.randomBytes(5).toString('hex')}`;
    const resolvedPortrait =
      modelImageUrl || pickRealMockPortrait(options.category, options.modelName);

    return {
      providerName: 'mock',
      providerJobId: jobId,
      status: 'COMPLETED',
      resultImageUrl: resolvedPortrait,
      storagePath: null,
      errorMessage: null,
    };
  }
}

/**
 * Pollinations AI provider (`STUDIO_AI_PROVIDER=pollinations` + `POLLINATIONS_API_KEY`):
 * - Uses Flux text-to-image for custom base model creation.
 * - Uses `POST https://gen.pollinations.ai/v1/images/edits` (image-to-image wardrobe edit)
 *   for virtual try-on so the exact selected person's face, body, hair, and pose are preserved.
 */
class PollinationsAiStudioProvider implements AiStudioProvider {
  readonly name: StudioAiProviderName = 'pollinations';

  private assertConfigured(): string {
    if (!env.pollinationsApiKey) {
      throw new AppError(
        503,
        'STUDIO_PROVIDER_NOT_CONFIGURED',
        'POLLINATIONS_API_KEY is not configured in backend/.env. Set STUDIO_AI_PROVIDER=mock for offline ₹0 testing or add POLLINATIONS_API_KEY.'
      );
    }
    return env.pollinationsApiKey;
  }

  private async downloadImageBuffer(imageUrl: string): Promise<{
    buffer: Buffer;
    mimeType: string;
  }> {
    let response: Response;
    try {
      response = await fetch(imageUrl, { method: 'GET' });
    } catch (err) {
      throw new AppError(
        502,
        'MODEL_IMAGE_DOWNLOAD_FAILED',
        `Failed to download model portrait from "${imageUrl}": ${(err as Error).message}`
      );
    }

    if (!response.ok) {
      throw new AppError(
        502,
        'MODEL_IMAGE_DOWNLOAD_FAILED',
        `Failed to download model portrait (${response.status} ${response.statusText}) from "${imageUrl}".`
      );
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length === 0) {
      throw new AppError(
        502,
        'MODEL_IMAGE_EMPTY',
        `Downloaded empty image buffer from "${imageUrl}".`
      );
    }

    const rawContentType = (response.headers.get('content-type') || 'image/jpeg')
      .split(';')[0]
      .trim()
      .toLowerCase();
    const mimeType = rawContentType.startsWith('image/') ? rawContentType : 'image/jpeg';

    return { buffer, mimeType };
  }

  private async parseImageEditResponse(res: Response): Promise<{
    buffer: Buffer;
    mimeType: string;
  }> {
    const contentType = (res.headers.get('content-type') || '').toLowerCase();

    if (contentType.includes('application/json')) {
      const json = (await res.json()) as {
        data?: Array<{ b64_json?: string; url?: string }>;
        error?: { message?: string };
      };
      const first = json?.data?.[0];

      if (first?.b64_json) {
        const cleaned = first.b64_json.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(cleaned, 'base64');
        if (buffer.length === 0) {
          throw new Error('Empty base64 image payload returned from image edit API.');
        }
        return { buffer, mimeType: 'image/png' };
      }

      if (first?.url) {
        return this.downloadImageBuffer(first.url);
      }

      throw new Error(
        json?.error?.message || 'Pollinations image edit JSON response omitted data[0].b64_json or data[0].url.'
      );
    }

    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length === 0) {
      throw new Error('Pollinations image edit endpoint returned an empty response body.');
    }

    // Detect occasional text/JSON error payloads served without JSON header
    if (!contentType.startsWith('image/')) {
      const headSnippet = buffer.slice(0, 120).toString('utf8').trim();
      if (headSnippet.startsWith('{')) {
        const parsed = JSON.parse(buffer.toString('utf8')) as {
          data?: Array<{ b64_json?: string; url?: string }>;
          error?: { message?: string };
        };
        const first = parsed?.data?.[0];
        if (first?.b64_json) {
          return {
            buffer: Buffer.from(first.b64_json.replace(/^data:image\/\w+;base64,/, ''), 'base64'),
            mimeType: 'image/png',
          };
        }
        if (first?.url) {
          return this.downloadImageBuffer(first.url);
        }
        throw new Error(parsed?.error?.message || headSnippet);
      }
    }

    return {
      buffer,
      mimeType: contentType.startsWith('image/') ? contentType.split(';')[0].trim() : 'image/png',
    };
  }

  private async requestPollinationsImageEdit(params: {
    apiKey: string;
    modelBuffer: Buffer;
    modelMimeType: string;
    editModel: string;
    prompt: string;
  }): Promise<{ buffer: Buffer; mimeType: string }> {
    const ext = params.modelMimeType.includes('png')
      ? 'png'
      : params.modelMimeType.includes('webp')
      ? 'webp'
      : 'jpg';

    const formData = new FormData();
    formData.append(
      'image',
      new Blob([new Uint8Array(params.modelBuffer)], { type: params.modelMimeType }),
      `model.${ext}`
    );
    formData.append('model', params.editModel);
    formData.append('prompt', params.prompt);

    const res = await fetch('https://gen.pollinations.ai/v1/images/edits', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
      },
      body: formData,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}: ${errText.slice(0, 180)}`);
    }

    return this.parseImageEditResponse(res);
  }

  async generateCustomModel(
    modelInput: CustomModelGenerationInput,
    promptSummary: string
  ): Promise<GeneratedModelAsset> {
    const apiKey = this.assertConfigured();
    const prompt = `Full-body editorial studio portrait facing camera, neutral light studio backdrop, wearing clean minimal base attire, ${promptSummary}`;
    const endpoint = `https://gen.pollinations.ai/image/${encodeURIComponent(
      prompt
    )}?model=flux&width=768&height=1024&nologo=true`;

    const res = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new AppError(
        502,
        'POLLINATIONS_GENERATION_FAILED',
        `Pollinations API error (${res.status}): ${errText.slice(0, 140)}`
      );
    }

    const mimeType = res.headers.get('content-type') || 'image/jpeg';
    const buffer = Buffer.from(await res.arrayBuffer());

    const stored = await uploadModelPhoto({
      bucket: 'user-models',
      userId: 'pollinations',
      buffer,
      mimeType: mimeType.startsWith('image/') ? mimeType : 'image/jpeg',
      prefix: `model-${modelInput.category.toLowerCase()}`,
    });

    return {
      providerName: 'pollinations',
      providerJobId: `pollinations-${crypto.randomBytes(5).toString('hex')}`,
      baseImageUrl: stored.imageUrl,
      turnaroundImageUrl: null,
      storagePath: stored.storagePath,
    };
  }

  async runVirtualTryOn(
    modelImageUrl: string | null | undefined,
    _garmentImageUrls: string[],
    options: VirtualTryOnOptions
  ): Promise<VirtualTryOnAsset> {
    const apiKey = this.assertConfigured();

    if (!modelImageUrl) {
      throw new AppError(
        400,
        'MODEL_IMAGE_REQUIRED',
        'The selected model does not have a base image URL required for image-edit virtual try-on.'
      );
    }

    // 1. Download the exact selected model image buffer (never silently fall back to text-to-image)
    const { buffer: modelBuffer, mimeType: modelMimeType } = await this.downloadImageBuffer(
      modelImageUrl
    );

    // 2. Build strict surgical identity-preserving clothing edit prompt
    const prompt = buildSurgicalTryOnPrompt(options);

    // 3. Try configured edit model (`kontext` by default), falling back ONLY to `klein` via /v1/images/edits
    const preferredEditModel = (env.pollinationsEditModel || 'kontext').trim() || 'kontext';
    const editModelCandidates =
      preferredEditModel === 'klein' ? ['klein'] : [preferredEditModel, 'klein'];

    let edited: { buffer: Buffer; mimeType: string } | null = null;
    let winningModel = preferredEditModel;
    let lastError = 'Unknown Pollinations edit failure';

    for (const candidateModel of editModelCandidates) {
      try {
        edited = await this.requestPollinationsImageEdit({
          apiKey,
          modelBuffer,
          modelMimeType,
          editModel: candidateModel,
          prompt,
        });
        winningModel = candidateModel;
        break;
      } catch (err) {
        lastError = `${candidateModel}: ${(err as Error).message}`;
        console.warn(`[EraFit AI] Pollinations edit attempt failed (${lastError})`);
      }
    }

    if (!edited) {
      throw new AppError(
        502,
        'POLLINATIONS_EDIT_FAILED',
        `Pollinations virtual try-on image edit failed across [${editModelCandidates.join(', ')}]: ${lastError}`
      );
    }

    console.log(`[EraFit AI] Pollinations edit succeeded using model=${winningModel}`);

    // 4. Persist resulting edited portrait into Supabase Storage (`tryon-results`)
    const stored = await uploadModelPhoto({
      bucket: 'tryon-results',
      userId: options.userId || 'pollinations',
      buffer: edited.buffer,
      mimeType: edited.mimeType,
      prefix: `tryon-${options.eraSlug}`,
    });

    return {
      providerName: 'pollinations-edit-v2',
      providerJobId: `pollinations-edit-${crypto.randomBytes(5).toString('hex')}`,
      status: 'COMPLETED',
      resultImageUrl: stored.imageUrl,
      storagePath: stored.storagePath,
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
    case 'pollinations':
      return new PollinationsAiStudioProvider();
    case 'fal':
      return new FalAiStudioProvider();
    case 'tryoncloud':
      return new TryOnCloudStudioProvider();
    case 'mock':
    default:
      return new MockAiStudioProvider();
  }
}
