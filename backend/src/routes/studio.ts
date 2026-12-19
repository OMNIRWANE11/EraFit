import crypto from 'crypto';
import fs from 'fs/promises';
import {
  FitPreference,
  GenerationStatus,
  ModelCategory,
  ModelSourceType,
  Prisma,
  SkinUndertone,
  StylingOption,
  TryOnScene,
} from '@prisma/client';
import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { z } from 'zod';
import { env } from '../config/env';
import { AppError } from '../db/defaults';
import { getPrismaClient } from '../db/prismaClient';
import { getDataStore } from '../db/store';
import { getUserId } from '../middleware/auth';
import { getAiStudioProvider } from '../services/aiStudioProvider';
import {
  buildIndianSizeChart,
  calculateColorHarmony,
  calculateFitPrediction,
  computeAnatomyProfile,
  GarmentSizeChart,
} from '../utils/fitEngine';

const router = Router();
const prisma = getPrismaClient();

const ALLOWED_IMAGE_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const LOCAL_UPLOAD_DIR = path.resolve(process.cwd(), '.data', 'studio-uploads');

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TO_EXT[file.mimetype.toLowerCase()]) {
      cb(
        new AppError(
          400,
          'INVALID_IMAGE_TYPE',
          'Only JPG, PNG, and WebP images (max 8MB) are allowed.'
        )
      );
      return;
    }
    cb(null, true);
  },
});

const categoryEnum = z.enum(['FEMALE', 'MALE']);
const undertoneEnum = z.enum(['WARM', 'NEUTRAL', 'COOL']);
const fitPrefEnum = z.enum(['SLIM', 'REGULAR', 'OVERSIZED']);
const stylingEnum = z.enum(['DEFAULT', 'TUCKED', 'UNTUCKED', 'SLEEVES_ROLLED']);
const sceneEnum = z.enum([
  'STUDIO',
  'COLLEGE_DAYLIGHT',
  'CORPORATE_OFFICE',
  'EVENING_DATE',
  'FESTIVE_LIGHTS',
]);

const generateModelSchema = z.object({
  name: z.string().trim().min(1, 'Model name is required').max(60),
  category: categoryEnum,
  ethnicity: z.string().trim().min(1).max(40).default('Indian'),
  ageBracket: z.string().trim().min(1).max(30).default('20s'),
  skinTone: z.string().trim().min(1).max(40).default('Medium Wheatish'),
  undertone: undertoneEnum.default('WARM'),
  hairColor: z.string().trim().min(1).max(40).default('Natural Black'),
  hairStyle: z.string().trim().min(1).max(60).default('Classic Textured'),
  facialHair: z.string().trim().max(60).nullable().optional(),
  glasses: z.string().trim().max(60).nullable().optional(),
  extraNotes: z
    .string()
    .trim()
    .max(200, 'Extra notes cannot exceed 200 characters')
    .nullable()
    .optional(),
  heightCm: z.number().min(130).max(220),
  weightKg: z.number().min(35).max(180),
  chestCm: z.number().min(65).max(155),
  waistCm: z.number().min(50).max(145),
  hipsCm: z.number().min(65).max(165),
  shoulderCm: z.number().min(30).max(70),
  isDefault: z.boolean().optional().default(false),
  isPrivate: z.boolean().optional().default(true),
});

const uploadBodySchema = z.object({
  name: z.string().trim().min(1, 'Model name is required').max(60),
  category: categoryEnum,
  ethnicity: z.string().trim().min(1).max(40).optional(),
  ageBracket: z.string().trim().min(1).max(30).optional(),
  skinTone: z.string().trim().min(1).max(40).optional(),
  undertone: undertoneEnum.optional(),
  hairColor: z.string().trim().min(1).max(40).optional(),
  hairStyle: z.string().trim().min(1).max(60).optional(),
  facialHair: z.string().trim().max(60).nullable().optional(),
  glasses: z.string().trim().max(60).nullable().optional(),
  extraNotes: z.string().trim().max(200).nullable().optional(),
  heightCm: z.coerce.number().min(130).max(220).optional(),
  weightKg: z.coerce.number().min(35).max(180).optional(),
  chestCm: z.coerce.number().min(65).max(155).optional(),
  waistCm: z.coerce.number().min(50).max(145).optional(),
  hipsCm: z.coerce.number().min(65).max(165).optional(),
  shoulderCm: z.coerce.number().min(30).max(70).optional(),
  isDefault: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .optional()
    .transform((v) => v === true || v === 'true'),
});

const updateModelSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  ethnicity: z.string().trim().min(1).max(40).optional(),
  ageBracket: z.string().trim().min(1).max(30).optional(),
  skinTone: z.string().trim().min(1).max(40).optional(),
  undertone: undertoneEnum.optional(),
  hairColor: z.string().trim().min(1).max(40).optional(),
  hairStyle: z.string().trim().min(1).max(60).optional(),
  facialHair: z.string().trim().max(60).nullable().optional(),
  glasses: z.string().trim().max(60).nullable().optional(),
  extraNotes: z
    .string()
    .trim()
    .max(200, 'Extra notes cannot exceed 200 characters')
    .nullable()
    .optional(),
  heightCm: z.number().min(130).max(220).optional(),
  weightKg: z.number().min(35).max(180).optional(),
  chestCm: z.number().min(65).max(155).optional(),
  waistCm: z.number().min(50).max(145).optional(),
  hipsCm: z.number().min(65).max(165).optional(),
  shoulderCm: z.number().min(30).max(70).optional(),
  isDefault: z.boolean().optional(),
  isPrivate: z.boolean().optional(),
});

const tryOnRequestSchema = z.object({
  fashionModelId: z.string().min(1, 'fashionModelId is required'),
  garmentIds: z
    .array(z.string().min(1))
    .min(1, 'Select at least 1 garment to try on')
    .max(6, 'At most 6 garments can be layered in a single try-on'),
  eraSlug: z.string().trim().min(1).optional(),
  fitPreference: fitPrefEnum.default('REGULAR'),
  stylingOption: stylingEnum.default('DEFAULT'),
  scene: sceneEnum.default('STUDIO'),
  isSavedLook: z.boolean().optional(),
});

function defaultMeasurementsForCategory(category: ModelCategory) {
  return category === 'MALE'
    ? { heightCm: 175, weightKg: 70, chestCm: 98, waistCm: 82, hipsCm: 96, shoulderCm: 45 }
    : { heightCm: 164, weightKg: 57, chestCm: 88, waistCm: 70, hipsCm: 94, shoulderCm: 38.5 };
}

async function ensureUserAndQuota(userId: string) {
  const store = await getDataStore();
  await store.ensureUser(userId);
  return prisma.userStudioQuota.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });
}

async function storeUploadedPhoto(
  userId: string,
  file: Express.Multer.File
): Promise<{ baseImageUrl: string; storagePath: string }> {
  const ext = ALLOWED_IMAGE_MIME_TO_EXT[file.mimetype.toLowerCase()] || 'jpg';
  const fileName = `${userId}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;

  if (env.supabaseUrl && env.supabaseServiceRoleKey) {
    const baseUrl = env.supabaseUrl.replace(/\/$/, '');
    const objectPath = `studio-models/${userId}/${fileName}`;
    const uploadEndpoint = `${baseUrl}/storage/v1/object/${env.supabaseStorageBucket}/${objectPath}`;

    const uploadRes = await fetch(uploadEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
        apikey: env.supabaseServiceRoleKey,
        'Content-Type': file.mimetype,
        'x-upsert': 'true',
      },
      body: new Uint8Array(file.buffer),
    });

    if (!uploadRes.ok) {
      const errText = await uploadRes.text();
      throw new AppError(
        502,
        'STORAGE_UPLOAD_FAILED',
        `Supabase Storage upload failed (${uploadRes.status}): ${errText.slice(0, 140)}`
      );
    }

    // Attempt signed URL for private bucket access; fallback to public object path
    const signEndpoint = `${baseUrl}/storage/v1/object/sign/${env.supabaseStorageBucket}/${objectPath}`;
    const signRes = await fetch(signEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
        apikey: env.supabaseServiceRoleKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ expiresIn: 60 * 60 * 24 * 365 }),
    });

    if (signRes.ok) {
      const signedJson = (await signRes.json()) as { signedURL?: string };
      if (signedJson.signedURL) {
        return {
          baseImageUrl: `${baseUrl}/storage/v1${signedJson.signedURL}`,
          storagePath: objectPath,
        };
      }
    }

    return {
      baseImageUrl: `${baseUrl}/storage/v1/object/public/${env.supabaseStorageBucket}/${objectPath}`,
      storagePath: objectPath,
    };
  }

  // TODO: Configure SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY in backend/.env to store private photos in Supabase Storage instead of local dev storage.
  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_UPLOAD_DIR, fileName), file.buffer);

  return {
    baseImageUrl: `${env.publicBackendUrl}/api/studio/uploads/${fileName}`,
    storagePath: `local:${fileName}`,
  };
}

async function deleteStoredPhoto(storagePath: string | null) {
  if (!storagePath) return;

  if (storagePath.startsWith('local:')) {
    const safeName = path.basename(storagePath.slice('local:'.length));
    await fs.unlink(path.join(LOCAL_UPLOAD_DIR, safeName)).catch(() => undefined);
    return;
  }

  if (env.supabaseUrl && env.supabaseServiceRoleKey) {
    const baseUrl = env.supabaseUrl.replace(/\/$/, '');
    await fetch(`${baseUrl}/storage/v1/object/${env.supabaseStorageBucket}/${storagePath}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
        apikey: env.supabaseServiceRoleKey,
      },
    }).catch(() => undefined);
  }
}

/**
 * Serves locally uploaded dev-fallback studio photos securely.
 */
router.get('/uploads/:fileName', async (req, res, next) => {
  try {
    const safeName = path.basename(req.params.fileName);
    const fullPath = path.join(LOCAL_UPLOAD_DIR, safeName);
    await fs.access(fullPath);
    return res.sendFile(fullPath);
  } catch {
    return next(new AppError(404, 'ASSET_NOT_FOUND', 'Uploaded studio image not found.'));
  }
});

/**
 * GET /api/studio/models
 * Returns all PRESET models plus the logged-in user's CUSTOM_AI and UPLOADED models,
 * along with their UserStudioQuota (auto-creating a quota row if missing).
 */
router.get('/models', async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const quota = await ensureUserAndQuota(userId);
    const categoryQuery =
      typeof req.query.category === 'string' &&
      (req.query.category.toUpperCase() === 'MALE' ||
        req.query.category.toUpperCase() === 'FEMALE')
        ? (req.query.category.toUpperCase() as ModelCategory)
        : undefined;

    const models = await prisma.fashionModel.findMany({
      where: {
        AND: [
          categoryQuery ? { category: categoryQuery } : {},
          {
            OR: [{ sourceType: ModelSourceType.PRESET }, { userId }],
          },
        ],
      },
      orderBy: [{ sourceType: 'asc' }, { isDefault: 'desc' }, { createdAt: 'desc' }],
    });

    return res.json({ models, quota });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/studio/models/generate
 * Validates inputs + quota, computes anatomy profile, calls aiStudioProvider.generateCustomModel,
 * saves FashionModel, and increments customModelsUsed.
 */
router.post('/models/generate', async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const payload = generateModelSchema.parse(req.body);
    const quota = await ensureUserAndQuota(userId);

    if (quota.customModelsUsed >= quota.customModelsLimit) {
      throw new AppError(
        429,
        'CUSTOM_MODEL_QUOTA_EXCEEDED',
        `You have reached your custom AI model limit (${quota.customModelsLimit}/${quota.customModelsLimit}).`
      );
    }

    const anatomy = computeAnatomyProfile({
      ...payload,
      category: payload.category,
      undertone: payload.undertone,
    });

    const provider = getAiStudioProvider();
    const generated = await provider.generateCustomModel(
      {
        name: payload.name,
        category: payload.category,
        ethnicity: payload.ethnicity,
        ageBracket: payload.ageBracket,
        skinTone: payload.skinTone,
        undertone: payload.undertone,
        hairColor: payload.hairColor,
        hairStyle: payload.hairStyle,
        facialHair: payload.facialHair ?? null,
        glasses: payload.glasses ?? null,
        extraNotes: payload.extraNotes ?? null,
        heightCm: payload.heightCm,
        weightKg: payload.weightKg,
        chestCm: payload.chestCm,
        waistCm: payload.waistCm,
        hipsCm: payload.hipsCm,
        shoulderCm: payload.shoulderCm,
        computedBuild: anatomy.computedBuild,
        computedBodyShape: anatomy.computedBodyShape,
      },
      anatomy.promptSummary
    );

    const { model, updatedQuota } = await prisma.$transaction(async (tx) => {
      const freshQuota = await tx.userStudioQuota.findUniqueOrThrow({ where: { userId } });
      if (freshQuota.customModelsUsed >= freshQuota.customModelsLimit) {
        throw new AppError(
          429,
          'CUSTOM_MODEL_QUOTA_EXCEEDED',
          `You have reached your custom AI model limit (${freshQuota.customModelsLimit}/${freshQuota.customModelsLimit}).`
        );
      }

      if (payload.isDefault) {
        await tx.fashionModel.updateMany({
          where: { userId },
          data: { isDefault: false },
        });
      }

      const created = await tx.fashionModel.create({
        data: {
          userId,
          name: payload.name,
          sourceType: ModelSourceType.CUSTOM_AI,
          category: payload.category,
          isDefault: payload.isDefault,
          isPrivate: payload.isPrivate,
          ethnicity: payload.ethnicity,
          ageBracket: payload.ageBracket,
          skinTone: payload.skinTone,
          undertone: payload.undertone as SkinUndertone,
          hairColor: payload.hairColor,
          hairStyle: payload.hairStyle,
          facialHair: payload.facialHair ?? null,
          glasses: payload.glasses ?? null,
          extraNotes: payload.extraNotes ?? null,
          heightCm: payload.heightCm,
          weightKg: payload.weightKg,
          chestCm: payload.chestCm,
          waistCm: payload.waistCm,
          hipsCm: payload.hipsCm,
          shoulderCm: payload.shoulderCm,
          computedBuild: anatomy.computedBuild,
          computedBodyShape: anatomy.computedBodyShape,
          promptSummary: anatomy.promptSummary,
          baseImageUrl: generated.baseImageUrl,
          turnaroundImageUrl: generated.turnaroundImageUrl,
          storagePath: generated.storagePath,
        },
      });

      const nextQuota = await tx.userStudioQuota.update({
        where: { userId },
        data: { customModelsUsed: { increment: 1 } },
      });

      return { model: created, updatedQuota: nextQuota };
    });

    return res.status(201).json({
      model,
      quota: updatedQuota,
      anatomy,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/studio/models/upload
 * Accepts a private full-body photo (max 8MB, JPG/PNG/WebP) via multer memory storage
 * plus optional measurements and saves a private UPLOADED FashionModel.
 */
router.post('/models/upload', uploadMiddleware.single('photo'), async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (!req.file) {
      throw new AppError(
        400,
        'PHOTO_REQUIRED',
        'Please attach a JPG, PNG, or WebP full-body image under the "photo" field.'
      );
    }

    const payload = uploadBodySchema.parse(req.body);
    const quota = await ensureUserAndQuota(userId);
    const defaults = defaultMeasurementsForCategory(payload.category);

    const measurements = {
      heightCm: payload.heightCm ?? defaults.heightCm,
      weightKg: payload.weightKg ?? defaults.weightKg,
      chestCm: payload.chestCm ?? defaults.chestCm,
      waistCm: payload.waistCm ?? defaults.waistCm,
      hipsCm: payload.hipsCm ?? defaults.hipsCm,
      shoulderCm: payload.shoulderCm ?? defaults.shoulderCm,
    };

    const undertone: SkinUndertone = payload.undertone ?? 'WARM';
    const skinTone = payload.skinTone ?? 'Medium Wheatish';
    const ethnicity = payload.ethnicity ?? 'Indian';
    const ageBracket = payload.ageBracket ?? '20s';
    const hairColor = payload.hairColor ?? 'Natural Black';
    const hairStyle = payload.hairStyle ?? 'Natural Style';

    const anatomy = computeAnatomyProfile({
      ...measurements,
      category: payload.category,
      ethnicity,
      ageBracket,
      skinTone,
      undertone,
      hairColor,
      hairStyle,
      facialHair: payload.facialHair ?? null,
      glasses: payload.glasses ?? null,
      extraNotes: payload.extraNotes ?? 'Private uploaded full-body reference photo',
    });

    const stored = await storeUploadedPhoto(userId, req.file);

    const model = await prisma.$transaction(async (tx) => {
      if (payload.isDefault) {
        await tx.fashionModel.updateMany({
          where: { userId },
          data: { isDefault: false },
        });
      }

      return tx.fashionModel.create({
        data: {
          userId,
          name: payload.name,
          sourceType: ModelSourceType.UPLOADED,
          category: payload.category,
          isDefault: payload.isDefault ?? false,
          isPrivate: true,
          ethnicity,
          ageBracket,
          skinTone,
          undertone,
          hairColor,
          hairStyle,
          facialHair: payload.facialHair ?? null,
          glasses: payload.glasses ?? null,
          extraNotes: payload.extraNotes ?? null,
          ...measurements,
          computedBuild: anatomy.computedBuild,
          computedBodyShape: anatomy.computedBodyShape,
          promptSummary: anatomy.promptSummary,
          baseImageUrl: stored.baseImageUrl,
          turnaroundImageUrl: null,
          storagePath: stored.storagePath,
        },
      });
    });

    return res.status(201).json({ model, quota });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/studio/models/:id
 * Updates model name, styling notes, or measurements and recomputes build, shape, and promptSummary.
 */
router.patch('/models/:id', async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const payload = updateModelSchema.parse(req.body);
    const existing = await prisma.fashionModel.findUnique({ where: { id: req.params.id } });

    if (!existing) {
      throw new AppError(404, 'MODEL_NOT_FOUND', 'Fashion model not found.');
    }
    if (existing.sourceType === ModelSourceType.PRESET) {
      throw new AppError(403, 'PRESET_IMMUTABLE', 'Pre-defined preset models cannot be modified.');
    }
    if (existing.userId !== userId) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have permission to edit this model.');
    }

    const merged = {
      heightCm: payload.heightCm ?? existing.heightCm,
      weightKg: payload.weightKg ?? existing.weightKg,
      chestCm: payload.chestCm ?? existing.chestCm,
      waistCm: payload.waistCm ?? existing.waistCm,
      hipsCm: payload.hipsCm ?? existing.hipsCm,
      shoulderCm: payload.shoulderCm ?? existing.shoulderCm,
      category: existing.category,
      ethnicity: payload.ethnicity ?? existing.ethnicity,
      ageBracket: payload.ageBracket ?? existing.ageBracket,
      skinTone: payload.skinTone ?? existing.skinTone,
      undertone: (payload.undertone ?? existing.undertone) as SkinUndertone,
      hairColor: payload.hairColor ?? existing.hairColor,
      hairStyle: payload.hairStyle ?? existing.hairStyle,
      facialHair: payload.facialHair !== undefined ? payload.facialHair : existing.facialHair,
      glasses: payload.glasses !== undefined ? payload.glasses : existing.glasses,
      extraNotes: payload.extraNotes !== undefined ? payload.extraNotes : existing.extraNotes,
    };

    const anatomy = computeAnatomyProfile(merged);

    const model = await prisma.$transaction(async (tx) => {
      if (payload.isDefault) {
        await tx.fashionModel.updateMany({
          where: { userId, id: { not: existing.id } },
          data: { isDefault: false },
        });
      }

      return tx.fashionModel.update({
        where: { id: existing.id },
        data: {
          name: payload.name ?? existing.name,
          ethnicity: merged.ethnicity,
          ageBracket: merged.ageBracket,
          skinTone: merged.skinTone,
          undertone: merged.undertone,
          hairColor: merged.hairColor,
          hairStyle: merged.hairStyle,
          facialHair: merged.facialHair,
          glasses: merged.glasses,
          extraNotes: merged.extraNotes,
          heightCm: merged.heightCm,
          weightKg: merged.weightKg,
          chestCm: merged.chestCm,
          waistCm: merged.waistCm,
          hipsCm: merged.hipsCm,
          shoulderCm: merged.shoulderCm,
          computedBuild: anatomy.computedBuild,
          computedBodyShape: anatomy.computedBodyShape,
          promptSummary: anatomy.promptSummary,
          isDefault: payload.isDefault !== undefined ? payload.isDefault : existing.isDefault,
          isPrivate: payload.isPrivate !== undefined ? payload.isPrivate : existing.isPrivate,
        },
      });
    });

    return res.json({ model, anatomy });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/studio/models/:id
 * Deletes a user-owned CUSTOM_AI or UPLOADED model and its TryOnResult rows,
 * refusing deletion of PRESET models.
 */
router.delete('/models/:id', async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const existing = await prisma.fashionModel.findUnique({ where: { id: req.params.id } });

    if (!existing) {
      throw new AppError(404, 'MODEL_NOT_FOUND', 'Fashion model not found.');
    }
    if (existing.sourceType === ModelSourceType.PRESET) {
      throw new AppError(403, 'PRESET_IMMUTABLE', 'Pre-defined preset models cannot be deleted.');
    }
    if (existing.userId !== userId) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have permission to delete this model.');
    }

    await prisma.$transaction(async (tx) => {
      await tx.tryOnResult.deleteMany({ where: { fashionModelId: existing.id } });
      await tx.fashionModel.delete({ where: { id: existing.id } });
    });

    await deleteStoredPhoto(existing.storagePath);

    return res.json({ deletedId: existing.id });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/studio/try-on
 * Builds a deterministic sorted outfitSignature, checks cached COMPLETED TryOnResults first
 * (returning immediately without deducting quota), and on cache miss validates quota for non-preset
 * models, computes fit & color harmony, invokes aiStudioProvider.runVirtualTryOn, and persists.
 */
router.post('/try-on', async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const payload = tryOnRequestSchema.parse(req.body);
    const quota = await ensureUserAndQuota(userId);

    const fashionModel = await prisma.fashionModel.findUnique({
      where: { id: payload.fashionModelId },
    });

    if (!fashionModel) {
      throw new AppError(404, 'MODEL_NOT_FOUND', 'Selected fashion model not found.');
    }
    if (fashionModel.sourceType !== ModelSourceType.PRESET && fashionModel.userId !== userId) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this private model.');
    }

    const sortedGarmentIds = [...new Set(payload.garmentIds)].sort();
    const outfitSignature = sortedGarmentIds.join('|');
    const fitPreference = payload.fitPreference as FitPreference;
    const stylingOption = payload.stylingOption as StylingOption;
    const scene = payload.scene as TryOnScene;

    // 1. Check TryOnResult cache BEFORE quota check or AI provider call
    const cachedHit = await prisma.tryOnResult.findUnique({
      where: {
        fashionModelId_outfitSignature_fitPreference_stylingOption_scene: {
          fashionModelId: fashionModel.id,
          outfitSignature,
          fitPreference,
          stylingOption,
          scene,
        },
      },
    });

    if (cachedHit && cachedHit.status === GenerationStatus.COMPLETED) {
      return res.json({
        tryOnResult: cachedHit,
        cached: true,
        quota,
      });
    }

    // 2. Enforce try-on quota for non-preset models on cache miss
    const requiresQuotaDeduction = fashionModel.sourceType !== ModelSourceType.PRESET;
    if (requiresQuotaDeduction && quota.tryOnsUsed >= quota.tryOnsLimit) {
      throw new AppError(
        429,
        'TRYON_QUOTA_EXCEEDED',
        `You have reached your virtual try-on quota (${quota.tryOnsLimit}/${quota.tryOnsLimit}) for custom/uploaded models.`
      );
    }

    const garments = await prisma.clothingItem.findMany({
      where: { id: { in: sortedGarmentIds } },
      include: { era: true },
    });

    if (garments.length === 0) {
      throw new AppError(404, 'GARMENTS_NOT_FOUND', 'No matching clothing items found.');
    }

    // Prioritize upper body or primary apparel item for sizing & palette anchor
    const categoryPriority: Record<string, number> = {
      Top: 1,
      Outerwear: 2,
      Bottom: 3,
      Shoes: 4,
      Hat: 5,
      Socks: 6,
    };
    const orderedGarments = [...garments].sort(
      (a, b) => (categoryPriority[a.category] ?? 99) - (categoryPriority[b.category] ?? 99)
    );
    const primaryGarment = orderedGarments[0];
    const resolvedEraSlug = payload.eraSlug || primaryGarment.era.slug;

    const modelMeasurements = {
      heightCm: fashionModel.heightCm,
      chestCm: fashionModel.chestCm,
      waistCm: fashionModel.waistCm,
      hipsCm: fashionModel.hipsCm,
      shoulderCm: fashionModel.shoulderCm,
    };

    const primaryChart =
      (primaryGarment.sizeChartJson as GarmentSizeChart | null) ||
      buildIndianSizeChart(
        primaryGarment.category,
        primaryGarment.gender,
        primaryGarment.styleVariant
      );

    const primaryFit = calculateFitPrediction(modelMeasurements, primaryChart, fitPreference);

    const perItemFits = orderedGarments.map((item) => {
      const chart =
        (item.sizeChartJson as GarmentSizeChart | null) ||
        buildIndianSizeChart(item.category, item.gender, item.styleVariant);
      const fit = calculateFitPrediction(modelMeasurements, chart, fitPreference);
      return {
        clothingItemId: item.id,
        name: item.name,
        category: item.category,
        recommendedSize: fit.recommendedSize,
        fitBreakdown: fit.fitBreakdown,
      };
    });

    const fitBreakdownPayload = {
      ...primaryFit.fitBreakdown,
      items: perItemFits,
    };

    const colorHarmony = calculateColorHarmony(fashionModel.undertone, {
      colorTemperature: primaryGarment.colorTemperature,
      colorHex: primaryGarment.colorHex,
      secondaryColorHex: primaryGarment.secondaryColorHex,
      colorPalette: primaryGarment.era.colorPalette,
    });

    const garmentImageUrls = orderedGarments.map(
      (g) =>
        g.flatLayImageUrl ||
        g.imageUrl ||
        `https://placehold.co/512x512/${g.colorHex.replace('#', '')}/FFFFFF.png?text=${encodeURIComponent(g.name)}`
    );

    const provider = getAiStudioProvider();
    const asset = await provider.runVirtualTryOn(fashionModel.baseImageUrl, garmentImageUrls, {
      modelName: fashionModel.name,
      category: fashionModel.category,
      eraSlug: resolvedEraSlug,
      garmentNames: orderedGarments.map((g) => g.name),
      fitPreference,
      stylingOption,
      scene,
      recommendedSize: primaryFit.recommendedSize,
      outfitSignature,
    });

    const { tryOnResult, updatedQuota } = await prisma.$transaction(async (tx) => {
      const saved = await tx.tryOnResult.upsert({
        where: {
          fashionModelId_outfitSignature_fitPreference_stylingOption_scene: {
            fashionModelId: fashionModel.id,
            outfitSignature,
            fitPreference,
            stylingOption,
            scene,
          },
        },
        update: {
          userId,
          garmentIds: sortedGarmentIds,
          eraSlug: resolvedEraSlug,
          status: asset.status as GenerationStatus,
          providerName: asset.providerName,
          providerJobId: asset.providerJobId,
          resultImageUrl: asset.resultImageUrl,
          storagePath: asset.storagePath,
          errorMessage: asset.errorMessage ?? null,
          recommendedSize: primaryFit.recommendedSize,
          fitBreakdownJson: fitBreakdownPayload as unknown as Prisma.InputJsonValue,
          colorHarmonyScore: colorHarmony.score,
          colorHarmonyNote: colorHarmony.note,
          ...(payload.isSavedLook !== undefined ? { isSavedLook: payload.isSavedLook } : {}),
        },
        create: {
          userId,
          fashionModelId: fashionModel.id,
          outfitSignature,
          garmentIds: sortedGarmentIds,
          eraSlug: resolvedEraSlug,
          fitPreference,
          stylingOption,
          scene,
          status: asset.status as GenerationStatus,
          providerName: asset.providerName,
          providerJobId: asset.providerJobId,
          resultImageUrl: asset.resultImageUrl,
          storagePath: asset.storagePath,
          errorMessage: asset.errorMessage ?? null,
          recommendedSize: primaryFit.recommendedSize,
          fitBreakdownJson: fitBreakdownPayload as unknown as Prisma.InputJsonValue,
          colorHarmonyScore: colorHarmony.score,
          colorHarmonyNote: colorHarmony.note,
          isSavedLook: payload.isSavedLook ?? false,
        },
      });

      const nextQuota =
        requiresQuotaDeduction && asset.status === 'COMPLETED'
          ? await tx.userStudioQuota.update({
              where: { userId },
              data: { tryOnsUsed: { increment: 1 } },
            })
          : quota;

      return { tryOnResult: saved, updatedQuota: nextQuota };
    });

    return res.status(201).json({
      tryOnResult,
      cached: false,
      quota: updatedQuota,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/studio/try-on/:id
 * Returns current TryOnResult status and payload for frontend polling.
 */
router.get('/try-on/:id', async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const tryOnResult = await prisma.tryOnResult.findUnique({
      where: { id: req.params.id },
      include: {
        fashionModel: {
          select: {
            id: true,
            name: true,
            sourceType: true,
            category: true,
            userId: true,
            baseImageUrl: true,
          },
        },
      },
    });

    if (!tryOnResult) {
      throw new AppError(404, 'TRYON_NOT_FOUND', 'Try-on result not found.');
    }

    if (
      tryOnResult.fashionModel.sourceType !== ModelSourceType.PRESET &&
      tryOnResult.userId &&
      tryOnResult.userId !== userId
    ) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this try-on result.');
    }

    return res.json({ tryOnResult });
  } catch (err) {
    return next(err);
  }
});

export default router;
