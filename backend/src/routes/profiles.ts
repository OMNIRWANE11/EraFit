import { Router } from 'express';
import { z } from 'zod';
import { MAX_PROFILES_PER_USER } from '../db/defaults';
import { getDataStore } from '../db/store';
import { getUserId } from '../middleware/auth';

const router = Router();

const createProfileSchema = z.object({
  profileName: z.string().min(1, 'Profile name is required').max(50),
  heightCm: z.number().min(130).max(220),
  chestCm: z.number().min(65).max(150),
  waistCm: z.number().min(50).max(140),
  hipsCm: z.number().min(65).max(155),
  shouldersCm: z.number().min(30).max(70),
  isDefault: z.boolean().optional(),
});

const updateProfileSchema = createProfileSchema.partial();

router.get('/', async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const store = await getDataStore();
    const profiles = await store.listProfiles(userId);
    res.json({ profiles, maxProfiles: MAX_PROFILES_PER_USER });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const payload = createProfileSchema.parse(req.body);
    const store = await getDataStore();
    const profile = await store.createProfile(userId, payload);
    const profiles = await store.listProfiles(userId);
    res.status(201).json({ profile, profiles, maxProfiles: MAX_PROFILES_PER_USER });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const payload = updateProfileSchema.parse(req.body);
    const store = await getDataStore();
    const profile = await store.updateProfile(userId, req.params.id, payload);
    const profiles = await store.listProfiles(userId);
    res.json({ profile, profiles, maxProfiles: MAX_PROFILES_PER_USER });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const store = await getDataStore();
    const result = await store.deleteProfile(userId, req.params.id);
    res.json({
      deletedId: result.deletedId,
      profiles: result.remaining,
      maxProfiles: MAX_PROFILES_PER_USER,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
