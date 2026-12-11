import {
  CartItem,
  ClothingItem,
  ClothingSize,
  Era,
  Gender,
  MannequinMeasurements,
  MannequinProfile,
  OutfitSummary,
  PlatformName,
  PriceComparisonResult,
  PriceSyncReport,
  User,
} from '@/types/erafit';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

let currentUserId = 'user-demo';

export function setApiUserId(userId: string) {
  currentUserId = userId || 'user-demo';
}

export function getApiUserId() {
  return currentUserId;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': currentUserId,
      ...(init.headers || {}),
    },
    cache: 'no-store',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = data?.error?.code || 'API_ERROR';
    const message = data?.error?.message || `Request failed with status ${res.status}`;
    throw new ApiError(res.status, code, message);
  }
  return data as T;
}

export const api = {
  getHealth: () => request<{ status: string; storageMode: string }>('/health'),

  getMe: () => request<{ user: User; profiles: MannequinProfile[] }>('/auth/me'),

  googleSync: (payload: {
    email: string;
    name?: string;
    avatarUrl?: string | null;
    mergeFromUserId?: string;
  }) =>
    request<{
      user: User;
      profiles: MannequinProfile[];
      cart: CartItem[];
      needsOnboarding: boolean;
    }>('/auth/google-sync', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  googleMockLogin: (email: string) =>
    request<
      | { needsOnboarding: true; email: string }
      | { needsOnboarding: false; user: User; profiles: MannequinProfile[]; cart: CartItem[] }
    >('/auth/google-mock', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  completeOnboarding: (payload: {
    email: string;
    name: string;
    gender: Gender;
    mergeFromUserId?: string;
  }) =>
    request<{ user: User; profiles: MannequinProfile[]; cart: CartItem[] }>('/auth/onboarding', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listEras: () => request<{ eras: Era[] }>('/eras'),

  getEra: (slug: string, params?: { gender?: string; occasion?: string; category?: string }) => {
    const sp = new URLSearchParams();
    if (params?.gender) sp.set('gender', params.gender);
    if (params?.occasion) sp.set('occasion', params.occasion);
    if (params?.category) sp.set('category', params.category);
    const qs = sp.toString();
    return request<{ era: Era; items: ClothingItem[] }>(`/eras/${slug}${qs ? `?${qs}` : ''}`);
  },

  listItems: (params?: {
    era?: string;
    gender?: string;
    occasion?: string;
    category?: string;
    search?: string;
  }) => {
    const sp = new URLSearchParams();
    if (params?.era) sp.set('era', params.era);
    if (params?.gender) sp.set('gender', params.gender);
    if (params?.occasion) sp.set('occasion', params.occasion);
    if (params?.category) sp.set('category', params.category);
    if (params?.search) sp.set('search', params.search);
    const qs = sp.toString();
    return request<{ items: ClothingItem[] }>(`/items${qs ? `?${qs}` : ''}`);
  },

  listProfiles: () => request<{ profiles: MannequinProfile[]; maxProfiles: number }>('/profiles'),

  createProfile: (payload: MannequinMeasurements & { profileName: string; isDefault?: boolean }) =>
    request<{ profile: MannequinProfile; profiles: MannequinProfile[]; maxProfiles: number }>(
      '/profiles',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  updateProfile: (
    id: string,
    payload: Partial<MannequinMeasurements & { profileName: string; isDefault: boolean }>
  ) =>
    request<{ profile: MannequinProfile; profiles: MannequinProfile[]; maxProfiles: number }>(
      `/profiles/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    ),

  deleteProfile: (id: string) =>
    request<{ deletedId: string; profiles: MannequinProfile[]; maxProfiles: number }>(
      `/profiles/${id}`,
      { method: 'DELETE' }
    ),

  listCart: () => request<{ items: CartItem[]; outfitSummary?: OutfitSummary }>('/cart'),

  addToCart: (payload: {
    clothingItemId: string;
    selectedSize?: ClothingSize;
    isEquippedOnMannequin?: boolean;
  }) =>
    request<{ items: CartItem[]; outfitSummary?: OutfitSummary }>('/cart', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  bulkAddToCart: (
    items: Array<{
      clothingItemId: string;
      selectedSize?: ClothingSize;
      isEquippedOnMannequin?: boolean;
    }>
  ) =>
    request<{ items: CartItem[]; outfitSummary?: OutfitSummary }>('/cart/bulk', {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),

  updateCartItem: (
    itemId: string,
    payload: { selectedSize?: ClothingSize; isEquippedOnMannequin?: boolean; quantity?: number }
  ) =>
    request<{ items: CartItem[]; outfitSummary?: OutfitSummary }>(`/cart/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  removeCartItem: (itemId: string) =>
    request<{ items: CartItem[]; outfitSummary?: OutfitSummary }>(`/cart/${itemId}`, {
      method: 'DELETE',
    }),

  clearCart: () => request<{ items: CartItem[]; outfitSummary?: OutfitSummary }>('/cart', { method: 'DELETE' }),

  compareOffers: (clothingItemId: string, size: ClothingSize) =>
    request<PriceComparisonResult & { item: ClothingItem }>(
      `/offers/compare?clothingItemId=${encodeURIComponent(clothingItemId)}&size=${encodeURIComponent(size)}`
    ),

  listManageOffers: (era?: string) =>
    request<{ eras: Era[]; items: ClothingItem[] }>(
      `/offers/manage${era ? `?era=${encodeURIComponent(era)}` : ''}`
    ),

  saveManageOffers: (
    clothingItemId: string,
    offers: Array<{
      platform: PlatformName;
      productUrl: string;
      priceInr: number;
      mrpInr?: number;
      availableSizes: ClothingSize[];
      inStock: boolean;
      deliveryEstimate?: string;
    }>
  ) =>
    request<{ item: ClothingItem }>('/offers/manage', {
      method: 'PUT',
      body: JSON.stringify({ clothingItemId, offers }),
    }),

  triggerPriceSync: () =>
    request<{ report: PriceSyncReport }>('/offers/sync', {
      method: 'POST',
    }),
};
