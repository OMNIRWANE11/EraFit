import { Router } from 'express';
import { z } from 'zod';
import { getDataStore } from '../db/store';
import { getUserId } from '../middleware/auth';
import { computeOutfitSummary } from '../utils/comparison';

const router = Router();

const sizeEnum = z.enum(['S', 'M', 'L', 'XL', 'XXL']);

const addCartSchema = z.object({
  clothingItemId: z.string().min(1),
  selectedSize: sizeEnum.optional(),
  isEquippedOnMannequin: z.boolean().optional(),
});

const bulkCartSchema = z.object({
  items: z.array(addCartSchema).min(1),
});

const updateCartSchema = z.object({
  selectedSize: sizeEnum.optional(),
  isEquippedOnMannequin: z.boolean().optional(),
  quantity: z.number().int().min(1).max(10).optional(),
});

router.get('/', async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const store = await getDataStore();
    const items = await store.listCart(userId);
    res.json({ items, outfitSummary: computeOutfitSummary(items) });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const payload = addCartSchema.parse(req.body);
    const store = await getDataStore();
    const items = await store.addToCart(userId, payload);
    res.status(201).json({ items, outfitSummary: computeOutfitSummary(items) });
  } catch (err) {
    next(err);
  }
});

router.post('/bulk', async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const payload = bulkCartSchema.parse(req.body);
    const store = await getDataStore();
    const items = await store.bulkAddToCart(userId, payload.items);
    res.status(201).json({ items, outfitSummary: computeOutfitSummary(items) });
  } catch (err) {
    next(err);
  }
});

router.patch('/:itemId', async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const payload = updateCartSchema.parse(req.body);
    const store = await getDataStore();
    const items = await store.updateCartItem(userId, req.params.itemId, payload);
    res.json({ items, outfitSummary: computeOutfitSummary(items) });
  } catch (err) {
    next(err);
  }
});

router.delete('/:itemId', async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const store = await getDataStore();
    const items = await store.removeCartItem(userId, req.params.itemId);
    res.json({ items, outfitSummary: computeOutfitSummary(items) });
  } catch (err) {
    next(err);
  }
});

router.delete('/', async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const store = await getDataStore();
    const items = await store.clearCart(userId);
    res.json({ items, outfitSummary: computeOutfitSummary(items) });
  } catch (err) {
    next(err);
  }
});

export default router;
