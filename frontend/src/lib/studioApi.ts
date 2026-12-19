import { ApiError, getApiUserId } from '@/lib/api';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export type ModelSourceType = 'PRESET' | 'CUSTOM_AI' | 'UPLOADED';
export type ModelCategory = 'FEMALE' | 'MALE';
export type SkinUndertone = 'WARM' | 'NEUTRAL' | 'COOL';
export type BodyBuild = 'SLIM' | 'ATHLETIC' | 'AVERAGE' | 'BROAD' | 'CURVY' | 'PLUS';
export type BodyShape = 'RECTANGLE' | 'HOURGLASS' | 'PEAR' | 'INVERTED_TRIANGLE' | 'APPLE';
export type FitPreference = 'SLIM' | 'REGULAR' | 'OVERSIZED';
export type StylingOption = 'DEFAULT' | 'TUCKED' | 'UNTUCKED' | 'SLEEVES_ROLLED';
export type TryOnScene =
  | 'STUDIO'
  | 'COLLEGE_DAYLIGHT'
  | 'CORPORATE_OFFICE'
  | 'EVENING_DATE'
  | 'FESTIVE_LIGHTS';
export type GenerationStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
export type FitEaseLabel = 'Snug' | 'Exact' | 'Comfortable' | 'Relaxed';

export interface FashionModel {
  id: string;
  userId: string | null;
  name: string;
  sourceType: ModelSourceType;
  category: ModelCategory;
  isDefault: boolean;
  isPrivate: boolean;
  ethnicity: string;
  ageBracket: string;
  skinTone: string;
  undertone: SkinUndertone;
  hairColor: string;
  hairStyle: string;
  facialHair: string | null;
  glasses: string | null;
  extraNotes: string | null;
  heightCm: number;
  weightKg: number;
  chestCm: number;
  waistCm: number;
  hipsCm: number;
  shoulderCm: number;
  computedBuild: BodyBuild;
  computedBodyShape: BodyShape;
  promptSummary: string;
  baseImageUrl: string | null;
  turnaroundImageUrl: string | null;
  storagePath: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserStudioQuota {
  id: string;
  userId: string;
  customModelsUsed: number;
  customModelsLimit: number;
  tryOnsUsed: number;
  tryOnsLimit: number;
  updatedAt: string;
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

export interface FitZones {
  shoulder: FitEaseLabel;
  chest: FitEaseLabel;
  waist: FitEaseLabel;
  length: FitEaseLabel;
}

export interface PerGarmentFit {
  clothingItemId: string;
  name: string;
  category: string;
  recommendedSize: string;
  fitBreakdown: FitZones;
}

export interface FitBreakdown extends FitZones {
  items?: PerGarmentFit[];
}

export interface TryOnResult {
  id: string;
  userId: string | null;
  fashionModelId: string;
  outfitSignature: string;
  garmentIds: string[];
  eraSlug: string;
  fitPreference: FitPreference;
  stylingOption: StylingOption;
  scene: TryOnScene;
  status: GenerationStatus;
  providerName: string | null;
  providerJobId: string | null;
  resultImageUrl: string | null;
  storagePath: string | null;
  errorMessage: string | null;
  recommendedSize: string | null;
  fitBreakdownJson: FitBreakdown | null;
  colorHarmonyScore: number | null;
  colorHarmonyNote: string | null;
  isSavedLook: boolean;
  createdAt: string;
  fashionModel?: Pick<
    FashionModel,
    'id' | 'name' | 'sourceType' | 'category' | 'userId' | 'baseImageUrl'
  >;
}

export interface GenerateStudioModelInput {
  name: string;
  category: ModelCategory;
  ethnicity?: string;
  ageBracket?: string;
  skinTone?: string;
  undertone?: SkinUndertone;
  hairColor?: string;
  hairStyle?: string;
  facialHair?: string | null;
  glasses?: string | null;
  extraNotes?: string | null;
  heightCm: number;
  weightKg: number;
  chestCm: number;
  waistCm: number;
  hipsCm: number;
  shoulderCm: number;
  isDefault?: boolean;
  isPrivate?: boolean;
}

export type UpdateStudioModelInput = Partial<Omit<GenerateStudioModelInput, 'category'>>;

export interface RunTryOnInput {
  fashionModelId: string;
  garmentIds: string[];
  eraSlug?: string;
  fitPreference: FitPreference;
  stylingOption: StylingOption;
  scene: TryOnScene;
  isSavedLook?: boolean;
}

async function studioRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
  const headers: Record<string, string> = {
    'x-user-id': getApiUserId(),
    ...((init.headers as Record<string, string>) || {}),
  };

  if (!isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = data?.error?.code || 'STUDIO_API_ERROR';
    const message = data?.error?.message || `Request failed with status ${res.status}`;
    throw new ApiError(res.status, code, message);
  }
  return data as T;
}

export const studioApi = {
  listModels: (category?: ModelCategory) => {
    const sp = new URLSearchParams();
    if (category) sp.set('category', category);
    const qs = sp.toString();
    return studioRequest<{ models: FashionModel[]; quota: UserStudioQuota }>(
      `/studio/models${qs ? `?${qs}` : ''}`
    );
  },

  generateModel: (payload: GenerateStudioModelInput) =>
    studioRequest<{
      model: FashionModel;
      quota: UserStudioQuota;
      anatomy: AnatomyProfileResult;
    }>('/studio/models/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  uploadModel: (formData: FormData) =>
    studioRequest<{ model: FashionModel; quota: UserStudioQuota }>('/studio/models/upload', {
      method: 'POST',
      body: formData,
    }),

  updateModel: (id: string, payload: UpdateStudioModelInput) =>
    studioRequest<{ model: FashionModel; anatomy: AnatomyProfileResult }>(`/studio/models/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteModel: (id: string) =>
    studioRequest<{ deletedId: string }>(`/studio/models/${id}`, {
      method: 'DELETE',
    }),

  runTryOn: (payload: RunTryOnInput) =>
    studioRequest<{
      tryOnResult: TryOnResult;
      cached: boolean;
      quota: UserStudioQuota;
    }>('/studio/try-on', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getTryOnStatus: (id: string) =>
    studioRequest<{ tryOnResult: TryOnResult }>(`/studio/try-on/${id}`),
};
