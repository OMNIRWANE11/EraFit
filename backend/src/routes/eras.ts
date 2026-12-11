import { Router } from 'express';
import { getDataStore } from '../db/store';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const store = await getDataStore();
    const eras = await store.listEras();
    res.json({ eras });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const store = await getDataStore();
    const { gender, occasion, category, search } = req.query;
    const result = await store.getEraBySlug(req.params.slug, {
      gender: typeof gender === 'string' ? gender : undefined,
      occasion: typeof occasion === 'string' ? occasion : undefined,
      category: typeof category === 'string' ? category : undefined,
      search: typeof search === 'string' ? search : undefined,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
