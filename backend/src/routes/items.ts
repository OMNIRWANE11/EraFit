import { Router } from 'express';
import { getDataStore } from '../db/store';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const store = await getDataStore();
    const { era, gender, occasion, category, search } = req.query;
    const items = await store.listItems({
      era: typeof era === 'string' ? era : undefined,
      gender: typeof gender === 'string' ? gender : undefined,
      occasion: typeof occasion === 'string' ? occasion : undefined,
      category: typeof category === 'string' ? category : undefined,
      search: typeof search === 'string' ? search : undefined,
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

export default router;
