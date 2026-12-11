import { Router } from 'express';
import { z } from 'zod';
import { getDataStore } from '../db/store';
import { runPriceSyncJob } from '../jobs/priceSyncJob';
import { ClothingSize } from '../types/models';
import { normalizePlatformName } from '../utils/affiliate';

const router = Router();

const sizeEnum = z.enum(['S', 'M', 'L', 'XL', 'XXL']);

const manageOfferEntrySchema = z.object({
  platform: z.string().min(1),
  productUrl: z.string().min(1, 'Product URL is required'),
  priceInr: z.number().int().min(1, 'Price must be at least ₹1'),
  mrpInr: z.number().int().min(1).optional(),
  availableSizes: z.array(sizeEnum),
  inStock: z.boolean(),
  deliveryEstimate: z.string().max(60).optional(),
});

const manageOffersPayloadSchema = z.object({
  clothingItemId: z.string().min(1),
  offers: z.array(manageOfferEntrySchema).min(1),
});

router.get('/compare', async (req, res, next) => {
  try {
    const clothingItemId = typeof req.query.clothingItemId === 'string' ? req.query.clothingItemId : '';
    if (!clothingItemId) {
      return res.status(400).json({
        error: { code: 'MISSING_ITEM_ID', message: 'Query parameter clothingItemId is required.' },
      });
    }
    const rawSize = typeof req.query.size === 'string' ? req.query.size.toUpperCase() : 'M';
    const selectedSize = sizeEnum.parse(rawSize) as ClothingSize;

    const store = await getDataStore();
    const comparison = await store.compareItemOffers(clothingItemId, selectedSize);
    res.json(comparison);
  } catch (err) {
    next(err);
  }
});

router.get('/manage', async (req, res, next) => {
  try {
    const era = typeof req.query.era === 'string' ? req.query.era : undefined;
    const store = await getDataStore();
    const [eras, items] = await Promise.all([
      store.listEras(),
      store.listItems(era ? { era } : {}),
    ]);
    res.json({ eras, items });
  } catch (err) {
    next(err);
  }
});

router.put('/manage', async (req, res, next) => {
  try {
    const payload = manageOffersPayloadSchema.parse(req.body);
    const normalizedOffers = payload.offers.map((o) => ({
      ...o,
      platform: normalizePlatformName(o.platform),
    }));

    const store = await getDataStore();
    const item = await store.upsertItemOffers(payload.clothingItemId, normalizedOffers);
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

router.post('/sync', async (_req, res, next) => {
  try {
    const report = await runPriceSyncJob();
    res.json({ report });
  } catch (err) {
    next(err);
  }
});

export default router;
