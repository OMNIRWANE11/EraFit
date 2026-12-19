'use client';

import { create } from 'zustand';
import { api, ApiError, setApiUserId } from '@/lib/api';
import {
  CartItem,
  ClothingSize,
  Gender,
  MannequinMeasurements,
  MannequinProfile,
  OutfitSummary,
  User,
} from '@/types/erafit';

const GUEST_STORAGE_KEY = 'erafit_guest_id';

const DEFAULT_MEASUREMENTS: MannequinMeasurements = {
  heightCm: 175,
  chestCm: 98,
  waistCm: 82,
  hipsCm: 96,
  shouldersCm: 46,
};

export interface ToastNotice {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'error';
}

function getOrCreateGuestId(): string {
  if (typeof window === 'undefined') return 'guest-default';
  let gid = window.localStorage.getItem(GUEST_STORAGE_KEY);
  if (!gid || !gid.startsWith('guest-')) {
    gid = `guest-${Math.random().toString(36).slice(2, 11)}`;
    window.localStorage.setItem(GUEST_STORAGE_KEY, gid);
  }
  return gid;
}

function pickInitialMeasurements(
  profiles: MannequinProfile[],
  preferredId: string | null
): { activeProfileId: string | null; measurements: MannequinMeasurements } {
  const chosen =
    profiles.find((p) => p.id === preferredId) ||
    profiles.find((p) => p.isDefault) ||
    profiles[0];
  if (!chosen) {
    return { activeProfileId: null, measurements: { ...DEFAULT_MEASUREMENTS } };
  }
  return {
    activeProfileId: chosen.id,
    measurements: {
      heightCm: chosen.heightCm,
      chestCm: chosen.chestCm,
      waistCm: chosen.waistCm,
      hipsCm: chosen.hipsCm,
      shouldersCm: chosen.shouldersCm,
    },
  };
}

interface EraFitState {
  initialized: boolean;
  loading: boolean;
  isAuthenticated: boolean;
  needsOnboarding: boolean;
  syncedEmail: string | null;
  user: User | null;
  profiles: MannequinProfile[];
  maxProfiles: number;
  activeProfileId: string | null;
  draftMeasurements: MannequinMeasurements;
  cart: CartItem[];
  outfitSummary: OutfitSummary | null;
  authModalOpen: boolean;
  toasts: ToastNotice[];

  setAuthModalOpen: (open: boolean) => void;
  pushToast: (toast: Omit<ToastNotice, 'id'>) => void;
  dismissToast: (id: string) => void;

  bootstrapGuest: () => Promise<void>;
  syncGoogleSession: (payload: {
    email: string;
    name?: string;
    image?: string | null;
  }) => Promise<void>;
  completeOnboarding: (payload: {
    email: string;
    name: string;
    gender: Gender;
  }) => Promise<void>;
  resetOnSignOut: () => Promise<void>;

  selectProfile: (profileId: string) => void;
  setDraftMeasurements: (partial: Partial<MannequinMeasurements>) => void;
  createProfile: (profileName: string, measurements: MannequinMeasurements) => Promise<boolean>;
  updateActiveProfile: (
    profileId: string,
    payload: Partial<MannequinMeasurements & { profileName: string; isDefault: boolean }>
  ) => Promise<boolean>;
  deleteProfile: (profileId: string) => Promise<void>;

  addToCart: (clothingItemId: string, selectedSize?: ClothingSize) => Promise<void>;
  acquireStyle: (clothingItemIds: string[], selectedSize?: ClothingSize) => Promise<void>;
  updateCartItem: (
    itemId: string,
    payload: { selectedSize?: ClothingSize; isEquippedOnMannequin?: boolean; quantity?: number }
  ) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
}

export const useEraFitStore = create<EraFitState>((set, get) => ({
  initialized: false,
  loading: false,
  isAuthenticated: false,
  needsOnboarding: false,
  syncedEmail: null,
  user: null,
  profiles: [],
  maxProfiles: 5,
  activeProfileId: null,
  draftMeasurements: { ...DEFAULT_MEASUREMENTS },
  cart: [],
  outfitSummary: null,
  authModalOpen: false,
  toasts: [],

  setAuthModalOpen: (open) => set({ authModalOpen: open }),

  pushToast: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 3800);
  },

  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  bootstrapGuest: async () => {
    const state = get();
    if ((state.initialized && !state.isAuthenticated) || state.loading) return;
    set({ loading: true });

    try {
      const guestId = getOrCreateGuestId();
      setApiUserId(guestId);

      const [me, cartRes] = await Promise.all([api.getMe(), api.listCart()]);
      const { activeProfileId, measurements } = pickInitialMeasurements(me.profiles, null);

      set({
        initialized: true,
        loading: false,
        isAuthenticated: false,
        needsOnboarding: false,
        syncedEmail: null,
        user: me.user,
        profiles: me.profiles,
        activeProfileId,
        draftMeasurements: measurements,
        cart: cartRes.items,
        outfitSummary: cartRes.outfitSummary ?? null,
      });
    } catch (err) {
      set({ initialized: true, loading: false });
      console.error('Failed to bootstrap guest session:', err);
    }
  },

  syncGoogleSession: async ({ email, name, image }) => {
    const normalized = email.trim().toLowerCase();
    const state = get();
    if (state.isAuthenticated && state.syncedEmail === normalized && state.initialized) {
      return;
    }

    set({ loading: true });
    try {
      const guestId =
        typeof window !== 'undefined' ? window.localStorage.getItem(GUEST_STORAGE_KEY) || undefined : undefined;
      const res = await api.googleSync({
        email: normalized,
        name,
        avatarUrl: image ?? null,
        mergeFromUserId: guestId,
      });

      setApiUserId(res.user.id);
      const { activeProfileId, measurements } = pickInitialMeasurements(res.profiles, null);

      set({
        initialized: true,
        loading: false,
        isAuthenticated: true,
        needsOnboarding: res.needsOnboarding,
        syncedEmail: normalized,
        user: res.user,
        profiles: res.profiles,
        activeProfileId,
        draftMeasurements: measurements,
        cart: res.cart,
        outfitSummary: null,
        authModalOpen: res.needsOnboarding ? true : state.authModalOpen,
      });
    } catch (err) {
      set({ initialized: true, loading: false });
      get().pushToast({
        title: 'Sync error',
        description:
          err instanceof Error ? err.message : 'Could not sync Google account with backend.',
        variant: 'error',
      });
    }
  },

  completeOnboarding: async ({ email, name, gender }) => {
    const guestId =
      typeof window !== 'undefined' ? window.localStorage.getItem(GUEST_STORAGE_KEY) || undefined : undefined;
    const res = await api.completeOnboarding({
      email,
      name,
      gender,
      mergeFromUserId: guestId,
    });

    setApiUserId(res.user.id);
    const { activeProfileId, measurements } = pickInitialMeasurements(res.profiles, null);

    set({
      initialized: true,
      isAuthenticated: true,
      needsOnboarding: false,
      syncedEmail: res.user.email.toLowerCase(),
      user: res.user,
      profiles: res.profiles,
      activeProfileId,
      draftMeasurements: measurements,
      cart: res.cart,
      authModalOpen: false,
    });
    get().pushToast({
      title: `Welcome to EraFit, ${res.user.name}`,
      description: `Saved your ${gender} profile and synced your studio.`,
    });
  },

  resetOnSignOut: async () => {
    set({
      initialized: false,
      isAuthenticated: false,
      needsOnboarding: false,
      syncedEmail: null,
      authModalOpen: false,
    });
    await get().bootstrapGuest();
    get().pushToast({ title: 'Signed out' });
  },

  selectProfile: (profileId) => {
    const found = get().profiles.find((p) => p.id === profileId);
    if (!found) return;
    set({
      activeProfileId: found.id,
      draftMeasurements: {
        heightCm: found.heightCm,
        chestCm: found.chestCm,
        waistCm: found.waistCm,
        hipsCm: found.hipsCm,
        shouldersCm: found.shouldersCm,
      },
    });
  },

  setDraftMeasurements: (partial) =>
    set((state) => ({
      draftMeasurements: { ...state.draftMeasurements, ...partial },
    })),

  createProfile: async (profileName, measurements) => {
    try {
      const res = await api.createProfile({
        profileName,
        ...measurements,
      });
      set({
        profiles: res.profiles,
        maxProfiles: res.maxProfiles,
        activeProfileId: res.profile.id,
        draftMeasurements: {
          heightCm: res.profile.heightCm,
          chestCm: res.profile.chestCm,
          waistCm: res.profile.waistCm,
          hipsCm: res.profile.hipsCm,
          shouldersCm: res.profile.shouldersCm,
        },
      });
      get().pushToast({
        title: 'Mannequin profile saved',
        description: `"${res.profile.profileName}" (${res.profiles.length}/${res.maxProfiles} used)`,
      });
      return true;
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to create mannequin profile.';
      get().pushToast({ title: 'Profile limit / error', description: msg, variant: 'error' });
      return false;
    }
  },

  updateActiveProfile: async (profileId, payload) => {
    try {
      const res = await api.updateProfile(profileId, payload);
      set({
        profiles: res.profiles,
        maxProfiles: res.maxProfiles,
      });
      get().pushToast({
        title: 'Profile updated',
        description: `Saved measurements for "${res.profile.profileName}"`,
      });
      return true;
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to update profile.';
      get().pushToast({ title: 'Update error', description: msg, variant: 'error' });
      return false;
    }
  },

  deleteProfile: async (profileId) => {
    try {
      const res = await api.deleteProfile(profileId);
      const next = pickInitialMeasurements(res.profiles, null);
      set({
        profiles: res.profiles,
        maxProfiles: res.maxProfiles,
        activeProfileId: next.activeProfileId,
        draftMeasurements: next.measurements,
      });
      get().pushToast({
        title: 'Profile removed',
        description: `${res.profiles.length}/${res.maxProfiles} profiles remaining`,
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to delete profile.';
      get().pushToast({ title: 'Delete error', description: msg, variant: 'error' });
    }
  },

  addToCart: async (clothingItemId, selectedSize = 'M') => {
    try {
      const res = await api.addToCart({
        clothingItemId,
        selectedSize,
        isEquippedOnMannequin: true,
      });
      set({ cart: res.items, outfitSummary: res.outfitSummary ?? null });
      get().pushToast({
        title: 'Added to Outfit Cart',
        description: 'Ready for Fit Twin Studio try-on and INR price comparison.',
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not add item to cart.';
      get().pushToast({ title: 'Cart error', description: msg, variant: 'error' });
    }
  },

  acquireStyle: async (clothingItemIds, selectedSize = 'M') => {
    if (clothingItemIds.length === 0) return;
    try {
      const res = await api.bulkAddToCart(
        clothingItemIds.map((id) => ({
          clothingItemId: id,
          selectedSize,
          isEquippedOnMannequin: true,
        }))
      );
      set({ cart: res.items, outfitSummary: res.outfitSummary ?? null });
      get().pushToast({
        title: 'Outfit Added to Cart!',
        description: `Added ${clothingItemIds.length} piece(s) in Size ${selectedSize} for INR price comparison.`,
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not acquire outfit.';
      get().pushToast({ title: 'Cart error', description: msg, variant: 'error' });
    }
  },

  updateCartItem: async (itemId, payload) => {
    try {
      const res = await api.updateCartItem(itemId, payload);
      set({ cart: res.items, outfitSummary: res.outfitSummary ?? null });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not update cart item.';
      get().pushToast({ title: 'Update error', description: msg, variant: 'error' });
    }
  },

  removeCartItem: async (itemId) => {
    try {
      const res = await api.removeCartItem(itemId);
      set({ cart: res.items, outfitSummary: res.outfitSummary ?? null });
      get().pushToast({ title: 'Removed from Cart' });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not remove item.';
      get().pushToast({ title: 'Error', description: msg, variant: 'error' });
    }
  },

  clearCart: async () => {
    try {
      const res = await api.clearCart();
      set({ cart: res.items, outfitSummary: res.outfitSummary ?? null });
      get().pushToast({ title: 'Cart cleared' });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not clear cart.';
      get().pushToast({ title: 'Error', description: msg, variant: 'error' });
    }
  },
}));
