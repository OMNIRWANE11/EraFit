import { createClient, SupabaseClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { env } from '../config/env';
import { AppError } from '../db/defaults';

export type StudioStorageBucket = 'user-models' | 'preset-models' | 'tryon-results';

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const LOCAL_STUDIO_UPLOAD_DIR = path.resolve(process.cwd(), '.data', 'studio-uploads');

let supabaseAdmin: SupabaseClient | null = null;
const verifiedBuckets = new Set<string>();

function getSupabaseAdmin(): SupabaseClient | null {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    return null;
  }
  if (!supabaseAdmin) {
    supabaseAdmin = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return supabaseAdmin;
}

async function ensureBucket(client: SupabaseClient, bucket: StudioStorageBucket): Promise<void> {
  if (verifiedBuckets.has(bucket)) return;

  const { error: getErr } = await client.storage.getBucket(bucket);
  if (!getErr) {
    verifiedBuckets.add(bucket);
    return;
  }

  const { error: createErr } = await client.storage.createBucket(bucket, {
    public: bucket === 'preset-models',
    fileSizeLimit: 8 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  });

  if (createErr && !createErr.message.toLowerCase().includes('already exists')) {
    throw new AppError(
      502,
      'STORAGE_BUCKET_ERROR',
      `Failed to initialize Supabase Storage bucket "${bucket}": ${createErr.message}`
    );
  }
  verifiedBuckets.add(bucket);
}

function parseStorageReference(storagePath: string): {
  kind: 'local' | 'supabase';
  bucket: StudioStorageBucket;
  objectPath: string;
} {
  if (storagePath.startsWith('local:')) {
    return {
      kind: 'local',
      bucket: 'user-models',
      objectPath: path.basename(storagePath.slice('local:'.length)),
    };
  }

  if (storagePath.startsWith('user-models:')) {
    return {
      kind: 'supabase',
      bucket: 'user-models',
      objectPath: storagePath.slice('user-models:'.length),
    };
  }

  if (storagePath.startsWith('preset-models:')) {
    return {
      kind: 'supabase',
      bucket: 'preset-models',
      objectPath: storagePath.slice('preset-models:'.length),
    };
  }

  if (storagePath.startsWith('tryon-results:')) {
    return {
      kind: 'supabase',
      bucket: 'tryon-results',
      objectPath: storagePath.slice('tryon-results:'.length),
    };
  }

  return {
    kind: 'supabase',
    bucket: 'user-models',
    objectPath: storagePath,
  };
}

/**
 * Uploads an image buffer to Supabase Storage (`user-models` or `preset-models`)
 * and falls back safely to local disk storage when Supabase credentials are absent.
 */
export async function uploadModelPhoto(params: {
  bucket?: StudioStorageBucket;
  userId?: string | null;
  buffer: Buffer;
  mimeType: string;
  prefix?: string;
}): Promise<{ imageUrl: string; storagePath: string }> {
  const bucket: StudioStorageBucket = params.bucket || 'user-models';
  const ext = MIME_TO_EXT[params.mimeType.toLowerCase()] || 'jpg';
  const safeOwner = (params.userId || 'shared').replace(/[^a-zA-Z0-9_-]/g, '_');
  const tag = params.prefix ? `${params.prefix}-` : '';
  const uniqueName = `${tag}${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const objectPath = `${safeOwner}/${uniqueName}`;

  const client = getSupabaseAdmin();
  if (client) {
    await ensureBucket(client, bucket);

    const { error: uploadError } = await client.storage
      .from(bucket)
      .upload(objectPath, params.buffer, {
        contentType: params.mimeType,
        upsert: true,
      });

    if (uploadError) {
      throw new AppError(
        502,
        'STORAGE_UPLOAD_FAILED',
        `Supabase Storage upload failed: ${uploadError.message}`
      );
    }

    const storagePath = `${bucket}:${objectPath}`;

    if (bucket === 'preset-models') {
      const { data: publicData } = client.storage.from(bucket).getPublicUrl(objectPath);
      if (publicData?.publicUrl) {
        return { imageUrl: publicData.publicUrl, storagePath };
      }
    }

    const { data: signedData, error: signError } = await client.storage
      .from(bucket)
      .createSignedUrl(objectPath, 60 * 60 * 24);

    if (!signError && signedData?.signedUrl) {
      return { imageUrl: signedData.signedUrl, storagePath };
    }

    const { data: fallbackPublic } = client.storage.from(bucket).getPublicUrl(objectPath);
    return {
      imageUrl: fallbackPublic.publicUrl,
      storagePath,
    };
  }

  // Local dev fallback when SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not configured
  const localFileName = `${safeOwner}-${uniqueName}`;
  await fs.mkdir(LOCAL_STUDIO_UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_STUDIO_UPLOAD_DIR, localFileName), params.buffer);

  return {
    imageUrl: `${env.publicBackendUrl}/api/studio/uploads/${localFileName}`,
    storagePath: `local:${localFileName}`,
  };
}

/**
 * Generates a fresh signed URL for private `user-models` objects or resolves public/local URLs.
 */
export async function getSignedModelUrl(
  storagePath: string | null | undefined,
  expiresInSeconds = 60 * 60 * 24
): Promise<string | null> {
  if (!storagePath) return null;

  const parsed = parseStorageReference(storagePath);
  if (parsed.kind === 'local') {
    return `${env.publicBackendUrl}/api/studio/uploads/${parsed.objectPath}`;
  }

  const client = getSupabaseAdmin();
  if (!client) return null;

  if (parsed.bucket === 'preset-models') {
    const { data } = client.storage.from(parsed.bucket).getPublicUrl(parsed.objectPath);
    return data?.publicUrl || null;
  }

  const { data, error } = await client.storage
    .from(parsed.bucket)
    .createSignedUrl(parsed.objectPath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    return null;
  }
  return data.signedUrl;
}

/**
 * Deletes an uploaded studio image from Supabase Storage or local fallback storage.
 */
export async function deleteModelPhoto(storagePath: string | null | undefined): Promise<void> {
  if (!storagePath) return;

  const parsed = parseStorageReference(storagePath);
  if (parsed.kind === 'local') {
    await fs.unlink(path.join(LOCAL_STUDIO_UPLOAD_DIR, parsed.objectPath)).catch(() => undefined);
    return;
  }

  const client = getSupabaseAdmin();
  if (!client) return;

  await client.storage.from(parsed.bucket).remove([parsed.objectPath]).catch(() => undefined);
}
