import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '..', '.env') });

const port = Number(process.env.PORT || 4000);

export const env = {
  port,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  useMockDb: process.env.USE_MOCK_DB !== 'false',
  databaseUrl: process.env.DATABASE_URL || '',
  amazonAssociateTag: process.env.AMAZON_ASSOCIATE_TAG || 'erafit-21',
  cuelinksSubId: process.env.CUELINKS_SUB_ID || 'erafit',
  studioAiProvider: (process.env.STUDIO_AI_PROVIDER || 'mock').toLowerCase(),
  pollinationsApiKey: process.env.POLLINATIONS_API_KEY || '',
  pollinationsEditModel: process.env.POLLINATIONS_EDIT_MODEL || 'kontext',
  falKey: process.env.FAL_KEY || '',
  tryonCloudApiKey: process.env.TRYONCLOUD_API_KEY || '',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  supabaseStorageBucket: process.env.SUPABASE_STORAGE_BUCKET || 'user-models',
  publicBackendUrl: process.env.PUBLIC_BACKEND_URL || `http://localhost:${port}`,
};
