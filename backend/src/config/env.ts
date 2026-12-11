import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '..', '.env') });

export const env = {
  port: Number(process.env.PORT || 4000),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  useMockDb: process.env.USE_MOCK_DB !== 'false',
  databaseUrl: process.env.DATABASE_URL || '',
  amazonAssociateTag: process.env.AMAZON_ASSOCIATE_TAG || 'erafit-21',
  cuelinksSubId: process.env.CUELINKS_SUB_ID || 'erafit',
};
