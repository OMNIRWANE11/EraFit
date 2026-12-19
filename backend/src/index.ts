import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { getDataStore, initDataStore } from './db/store';
import { startPriceSyncScheduler } from './jobs/priceSyncJob';
import { errorHandler, resolveUserMiddleware } from './middleware/auth';
import authRoutes from './routes/auth';
import cartRoutes from './routes/cart';
import erasRoutes from './routes/eras';
import itemsRoutes from './routes/items';
import offersRoutes from './routes/offers';
import profilesRoutes from './routes/profiles';
import studioRoutes from './routes/studio';

const app = express();

app.use(
  cors({
    origin: env.corsOrigin === '*' ? true : [env.corsOrigin, 'http://127.0.0.1:3000'],
    credentials: true,
  })
);
app.use(express.json());
app.use(resolveUserMiddleware);

app.get('/api/health', async (_req, res) => {
  const store = await getDataStore();
  res.json({
    status: 'ok',
    service: 'erafit-backend',
    storageMode: store.mode,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/eras', erasRoutes);
app.use('/api/items', itemsRoutes);
app.use('/api/profiles', profilesRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/offers', offersRoutes);
app.use('/api/studio', studioRoutes);

app.use(errorHandler);

async function start() {
  await initDataStore();
  startPriceSyncScheduler();
  app.listen(env.port, () => {
    console.log(`[EraFit API] Listening on http://localhost:${env.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start backend server:', err);
  process.exit(1);
});
