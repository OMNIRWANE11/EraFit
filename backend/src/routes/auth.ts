import { Router } from 'express';
import { z } from 'zod';
import { getDataStore } from '../db/store';
import { getUserId } from '../middleware/auth';

const router = Router();

const googleSyncSchema = z.object({
  email: z.string().email('Valid email is required'),
  name: z.string().optional(),
  avatarUrl: z.string().url().nullable().optional(),
  mergeFromUserId: z.string().optional(),
});

const googleMockSchema = z.object({
  email: z.string().email('Please enter a valid Gmail address'),
});

const onboardingSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2, 'Name must be at least 2 characters').max(80),
  gender: z.enum(['Male', 'Female', 'Other']),
  mergeFromUserId: z.string().optional(),
});

router.post('/google-sync', async (req, res, next) => {
  try {
    const payload = googleSyncSchema.parse(req.body);
    const store = await getDataStore();
    const result = await store.syncGoogleUser(payload);
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/google-mock', async (req, res, next) => {
  try {
    const { email } = googleMockSchema.parse(req.body);
    const store = await getDataStore();
    const existing = await store.findUserByEmail(email);

    if (!existing) {
      return res.json({
        needsOnboarding: true,
        email: email.trim().toLowerCase(),
      });
    }

    const profiles = await store.listProfiles(existing.id);
    const cart = await store.listCart(existing.id);
    return res.json({
      needsOnboarding: !existing.onboardingCompleted || !existing.gender,
      user: existing,
      profiles,
      cart,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/onboarding', async (req, res, next) => {
  try {
    const payload = onboardingSchema.parse(req.body);
    const store = await getDataStore();
    const { user, profiles } = await store.createUserWithDefaultProfile(payload);
    const cart = await store.listCart(user.id);
    return res.status(200).json({
      user,
      profiles,
      cart,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const store = await getDataStore();
    const user = await store.ensureUser(userId);
    const profiles = await store.listProfiles(user.id);
    return res.json({ user, profiles });
  } catch (err) {
    next(err);
  }
});

export default router;
