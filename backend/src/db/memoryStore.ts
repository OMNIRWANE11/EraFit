import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { SEED_ERAS, SEED_ITEMS } from '../data/seedData';
import {
  CartItemRecord,
  ClothingCategory,
  ClothingItemRecord,
  ClothingSize,
  EraRecord,
  Gender,
  MannequinProfileRecord,
  PlatformName,
  PriceComparisonResult,
  UserRecord,
} from '../types/models';
import {
  buildAffiliateUrl,
  extractBaseProductUrl,
  validateProductUrl,
} from '../utils/affiliate';
import { compareOffersForSize } from '../utils/comparison';
import { AppError, getDefaultMeasurementsForGender, MAX_PROFILES_PER_USER } from './defaults';

export interface ManageOfferInput {
  platform: PlatformName;
  productUrl: string;
  priceInr: number;
  mrpInr?: number;
  availableSizes: ClothingSize[];
  inStock: boolean;
  deliveryEstimate?: string;
}

interface PersistedState {
  users: UserRecord[];
  profiles: MannequinProfileRecord[];
  cartItems: CartItemRecord[];
}

export interface ItemFilterQuery {
  era?: string;
  gender?: string;
  occasion?: string;
  category?: string;
  search?: string;
}

export interface CreateProfileInput {
  profileName: string;
  heightCm: number;
  chestCm: number;
  waistCm: number;
  hipsCm: number;
  shouldersCm: number;
  isDefault?: boolean;
}

export interface UpdateProfileInput {
  profileName?: string;
  heightCm?: number;
  chestCm?: number;
  waistCm?: number;
  hipsCm?: number;
  shouldersCm?: number;
  isDefault?: boolean;
}

export class MemoryStore {
  private readonly dataFile: string;
  private eras: EraRecord[] = SEED_ERAS;
  private items: ClothingItemRecord[] = SEED_ITEMS;
  private state: PersistedState;

  constructor(dataDir = path.resolve(process.cwd(), '.data')) {
    this.dataFile = path.join(dataDir, 'erafit-dev.json');
    this.state = this.loadOrInitialize();
  }

  private loadOrInitialize(): PersistedState {
    try {
      if (fs.existsSync(this.dataFile)) {
        const raw = fs.readFileSync(this.dataFile, 'utf-8');
        const parsed = JSON.parse(raw) as PersistedState;
        if (Array.isArray(parsed.users) && Array.isArray(parsed.profiles) && Array.isArray(parsed.cartItems)) {
          return parsed;
        }
      }
    } catch (err) {
      console.warn('Could not read local dev store, creating fresh seed state:', err);
    }

    const now = new Date().toISOString();
    const initial: PersistedState = {
      users: [
        {
          id: 'user-demo',
          email: 'demo@erafit.in',
          name: 'Aarav Sharma',
          gender: 'Male',
          avatarUrl: null,
          authProvider: 'google_mock',
          onboardingCompleted: true,
          createdAt: now,
          updatedAt: now,
        },
      ],
      profiles: [
        {
          id: 'profile-demo-1',
          userId: 'user-demo',
          profileName: 'Everyday Campus Fit',
          heightCm: 175,
          chestCm: 98,
          waistCm: 82,
          hipsCm: 96,
          shouldersCm: 46,
          isDefault: true,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'profile-demo-2',
          userId: 'user-demo',
          profileName: 'Festive Layering Fit',
          heightCm: 176,
          chestCm: 102,
          waistCm: 85,
          hipsCm: 98,
          shouldersCm: 47.5,
          isDefault: false,
          createdAt: now,
          updatedAt: now,
        },
      ],
      cartItems: [],
    };
    this.persistState(initial);
    return initial;
  }

  private persistState(stateToSave: PersistedState = this.state) {
    try {
      const dir = path.dirname(this.dataFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.dataFile, JSON.stringify(stateToSave, null, 2), 'utf-8');
    } catch (err) {
      console.warn('Failed to persist memory store to disk:', err);
    }
  }

  async ensureUser(userId: string): Promise<UserRecord> {
    const existing = this.state.users.find((u) => u.id === userId);
    if (existing) return existing;

    // Auto-provision guest session accounts seamlessly in Phase 1
    if (userId.startsWith('guest-')) {
      const now = new Date().toISOString();
      const guestUser: UserRecord = {
        id: userId,
        email: `${userId}@guest.erafit.local`,
        name: 'Guest Stylist',
        gender: 'Other',
        avatarUrl: null,
        authProvider: 'guest',
        onboardingCompleted: true,
        createdAt: now,
        updatedAt: now,
      };
      this.state.users.push(guestUser);
      const defaults = getDefaultMeasurementsForGender('Other');
      this.state.profiles.push({
        id: `profile-${crypto.randomUUID().slice(0, 8)}`,
        userId,
        profileName: 'Default Studio Fit',
        ...defaults,
        isDefault: true,
        createdAt: now,
        updatedAt: now,
      });
      this.persistState();
      return guestUser;
    }

    throw new AppError(404, 'USER_NOT_FOUND', 'User session not found.');
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    return this.state.users.find((u) => u.email.toLowerCase() === normalized) || null;
  }

  async findUserById(userId: string): Promise<UserRecord | null> {
    return this.state.users.find((u) => u.id === userId) || null;
  }

  private mergeGuestCart(targetUserId: string, mergeFromUserId?: string) {
    if (!mergeFromUserId || !mergeFromUserId.startsWith('guest-') || mergeFromUserId === targetUserId) {
      return;
    }
    const now = new Date().toISOString();
    const guestItems = this.state.cartItems.filter((c) => c.userId === mergeFromUserId);
    for (const item of guestItems) {
      const exists = this.state.cartItems.some(
        (c) => c.userId === targetUserId && c.clothingItemId === item.clothingItemId
      );
      if (!exists) {
        this.state.cartItems.push({
          ...item,
          id: `cart-${crypto.randomUUID().slice(0, 10)}`,
          userId: targetUserId,
          updatedAt: now,
        });
      }
    }
  }

  async syncGoogleUser(input: {
    email: string;
    name?: string;
    avatarUrl?: string | null;
    mergeFromUserId?: string;
  }): Promise<{
    user: UserRecord;
    profiles: MannequinProfileRecord[];
    cart: CartItemRecord[];
    needsOnboarding: boolean;
  }> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const now = new Date().toISOString();
    let user = await this.findUserByEmail(normalizedEmail);

    if (!user) {
      const defaults = getDefaultMeasurementsForGender('Other');
      user = {
        id: `user-${crypto.randomUUID().slice(0, 10)}`,
        email: normalizedEmail,
        name: (input.name || '').trim(),
        gender: null,
        avatarUrl: input.avatarUrl ?? null,
        authProvider: 'google',
        onboardingCompleted: false,
        createdAt: now,
        updatedAt: now,
      };
      this.state.users.push(user);
      this.state.profiles.push({
        id: `profile-${crypto.randomUUID().slice(0, 10)}`,
        userId: user.id,
        profileName: 'Default Studio Fit',
        ...defaults,
        isDefault: true,
        createdAt: now,
        updatedAt: now,
      });
    } else {
      if (input.avatarUrl && !user.avatarUrl) user.avatarUrl = input.avatarUrl;
      if (input.name && !user.name.trim()) user.name = input.name.trim();
      user.updatedAt = now;
    }

    this.mergeGuestCart(user.id, input.mergeFromUserId);
    this.persistState();

    const profiles = await this.listProfiles(user.id);
    const cart = await this.listCart(user.id);
    const needsOnboarding = !user.onboardingCompleted || !user.gender || !user.name.trim();
    return { user, profiles, cart, needsOnboarding };
  }

  async createUserWithDefaultProfile(input: {
    email: string;
    name: string;
    gender: Gender;
    mergeFromUserId?: string;
  }): Promise<{ user: UserRecord; profiles: MannequinProfileRecord[] }> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const now = new Date().toISOString();
    const existing = await this.findUserByEmail(normalizedEmail);
    const defaults = getDefaultMeasurementsForGender(input.gender);

    if (existing) {
      const wasIncomplete = !existing.onboardingCompleted;
      existing.name = input.name.trim();
      existing.gender = input.gender;
      existing.onboardingCompleted = true;
      existing.updatedAt = now;

      const userProfiles = this.state.profiles.filter((p) => p.userId === existing.id);
      if (userProfiles.length === 0) {
        this.state.profiles.push({
          id: `profile-${crypto.randomUUID().slice(0, 10)}`,
          userId: existing.id,
          profileName: `${existing.name.split(' ')[0]}'s Fit`,
          ...defaults,
          isDefault: true,
          createdAt: now,
          updatedAt: now,
        });
      } else if (wasIncomplete && userProfiles.length === 1) {
        userProfiles[0].profileName = `${existing.name.split(' ')[0]}'s Fit`;
        userProfiles[0].heightCm = defaults.heightCm;
        userProfiles[0].chestCm = defaults.chestCm;
        userProfiles[0].waistCm = defaults.waistCm;
        userProfiles[0].hipsCm = defaults.hipsCm;
        userProfiles[0].shouldersCm = defaults.shouldersCm;
        userProfiles[0].updatedAt = now;
      }

      this.mergeGuestCart(existing.id, input.mergeFromUserId);
      this.persistState();
      const profiles = await this.listProfiles(existing.id);
      return { user: existing, profiles };
    }

    const user: UserRecord = {
      id: `user-${crypto.randomUUID().slice(0, 10)}`,
      email: normalizedEmail,
      name: input.name.trim(),
      gender: input.gender,
      avatarUrl: null,
      authProvider: 'google',
      onboardingCompleted: true,
      createdAt: now,
      updatedAt: now,
    };

    const defaultProfile: MannequinProfileRecord = {
      id: `profile-${crypto.randomUUID().slice(0, 10)}`,
      userId: user.id,
      profileName: `${input.name.trim().split(' ')[0]}'s Fit`,
      ...defaults,
      isDefault: true,
      createdAt: now,
      updatedAt: now,
    };

    this.state.users.push(user);
    this.state.profiles.push(defaultProfile);
    this.mergeGuestCart(user.id, input.mergeFromUserId);

    this.persistState();
    return { user, profiles: [defaultProfile] };
  }

  async listEras(): Promise<Array<EraRecord & { itemCount: number }>> {
    return [...this.eras]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((era) => ({
        ...era,
        itemCount: this.items.filter((item) => item.eraId === era.id).length,
      }));
  }

  async getEraBySlug(slug: string, filters?: ItemFilterQuery) {
    const era = this.eras.find((e) => e.slug.toLowerCase() === slug.toLowerCase());
    if (!era) {
      throw new AppError(404, 'ERA_NOT_FOUND', `Era '${slug}' not found.`);
    }
    const items = await this.listItems({ ...filters, era: era.slug });
    return { era, items };
  }

  async listItems(filters: ItemFilterQuery = {}): Promise<Array<ClothingItemRecord & { era: EraRecord }>> {
    const eraMap = new Map(this.eras.map((e) => [e.id, e]));
    let results = this.items.slice();

    if (filters.era && filters.era !== 'all') {
      const eraMatch = this.eras.find(
        (e) => e.slug.toLowerCase() === filters.era!.toLowerCase() || e.id === filters.era
      );
      results = eraMatch ? results.filter((i) => i.eraId === eraMatch.id) : [];
    }

    if (filters.gender && filters.gender !== 'All') {
      const g = filters.gender.toLowerCase();
      if (g === 'male' || g === 'female') {
        results = results.filter(
          (i) => i.gender.toLowerCase() === g || i.gender === 'Unisex'
        );
      }
    }

    if (filters.category && filters.category !== 'All') {
      results = results.filter(
        (i) => i.category.toLowerCase() === filters.category!.toLowerCase()
      );
    }

    if (filters.occasion && filters.occasion !== 'All') {
      const occ = filters.occasion.toLowerCase();
      results = results.filter((i) =>
        i.occasions.some((tag) => tag.toLowerCase().includes(occ))
      );
    }

    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      results = results.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          i.fabric.toLowerCase().includes(q)
      );
    }

    const categoryOrder: Record<ClothingCategory, number> = {
      Hat: 1,
      Top: 2,
      Outerwear: 3,
      Bottom: 4,
      Socks: 5,
      Shoes: 6,
    };

    return results
      .sort((a, b) => categoryOrder[a.category] - categoryOrder[b.category])
      .map((item) => ({
        ...item,
        era: eraMap.get(item.eraId)!,
      }));
  }

  async listProfiles(userId: string): Promise<MannequinProfileRecord[]> {
    await this.ensureUser(userId);
    return this.state.profiles
      .filter((p) => p.userId === userId)
      .sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || a.createdAt.localeCompare(b.createdAt));
  }

  async createProfile(userId: string, input: CreateProfileInput): Promise<MannequinProfileRecord> {
    await this.ensureUser(userId);
    const existing = this.state.profiles.filter((p) => p.userId === userId);
    if (existing.length >= MAX_PROFILES_PER_USER) {
      throw new AppError(
        400,
        'MAX_PROFILES_REACHED',
        `Maximum of ${MAX_PROFILES_PER_USER} mannequin measurement profiles allowed per account.`
      );
    }

    const now = new Date().toISOString();
    const shouldBeDefault = input.isDefault || existing.length === 0;
    if (shouldBeDefault) {
      for (const p of existing) {
        p.isDefault = false;
      }
    }

    const created: MannequinProfileRecord = {
      id: `profile-${crypto.randomUUID().slice(0, 10)}`,
      userId,
      profileName: input.profileName.trim(),
      heightCm: input.heightCm,
      chestCm: input.chestCm,
      waistCm: input.waistCm,
      hipsCm: input.hipsCm,
      shouldersCm: input.shouldersCm,
      isDefault: shouldBeDefault,
      createdAt: now,
      updatedAt: now,
    };

    this.state.profiles.push(created);
    this.persistState();
    return created;
  }

  async updateProfile(
    userId: string,
    profileId: string,
    input: UpdateProfileInput
  ): Promise<MannequinProfileRecord> {
    await this.ensureUser(userId);
    const profile = this.state.profiles.find((p) => p.id === profileId && p.userId === userId);
    if (!profile) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'Mannequin profile not found.');
    }

    if (input.isDefault) {
      for (const p of this.state.profiles) {
        if (p.userId === userId) {
          p.isDefault = p.id === profileId;
        }
      }
    }

    if (input.profileName !== undefined) profile.profileName = input.profileName.trim();
    if (input.heightCm !== undefined) profile.heightCm = input.heightCm;
    if (input.chestCm !== undefined) profile.chestCm = input.chestCm;
    if (input.waistCm !== undefined) profile.waistCm = input.waistCm;
    if (input.hipsCm !== undefined) profile.hipsCm = input.hipsCm;
    if (input.shouldersCm !== undefined) profile.shouldersCm = input.shouldersCm;
    profile.updatedAt = new Date().toISOString();

    this.persistState();
    return profile;
  }

  async deleteProfile(userId: string, profileId: string): Promise<{ deletedId: string; remaining: MannequinProfileRecord[] }> {
    await this.ensureUser(userId);
    const index = this.state.profiles.findIndex((p) => p.id === profileId && p.userId === userId);
    if (index === -1) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'Mannequin profile not found.');
    }

    const wasDefault = this.state.profiles[index].isDefault;
    this.state.profiles.splice(index, 1);

    const remaining = this.state.profiles.filter((p) => p.userId === userId);
    if (wasDefault && remaining.length > 0) {
      remaining[0].isDefault = true;
    }

    this.persistState();
    return { deletedId: profileId, remaining };
  }

  private hydrateCartItem(cartItem: CartItemRecord): CartItemRecord {
    const item = this.items.find((i) => i.id === cartItem.clothingItemId);
    const era = item ? this.eras.find((e) => e.id === item.eraId) : undefined;
    const priceComparison = item
      ? compareOffersForSize(item.id, item.offers, cartItem.selectedSize)
      : undefined;
    return {
      ...cartItem,
      clothingItem: item ? { ...item, era } : undefined,
      priceComparison,
    };
  }

  async compareItemOffers(
    clothingItemId: string,
    size: ClothingSize
  ): Promise<PriceComparisonResult & { item: ClothingItemRecord & { era?: EraRecord } }> {
    const item = this.items.find((i) => i.id === clothingItemId);
    if (!item) {
      throw new AppError(404, 'ITEM_NOT_FOUND', 'Clothing item not found.');
    }
    const era = this.eras.find((e) => e.id === item.eraId);
    const comparison = compareOffersForSize(item.id, item.offers, size);
    return {
      ...comparison,
      item: { ...item, era },
    };
  }

  async upsertItemOffers(
    clothingItemId: string,
    offers: ManageOfferInput[]
  ): Promise<ClothingItemRecord & { era?: EraRecord }> {
    const item = this.items.find((i) => i.id === clothingItemId);
    if (!item) {
      throw new AppError(404, 'ITEM_NOT_FOUND', 'Clothing item not found.');
    }

    const nowIso = new Date().toISOString();
    for (const input of offers) {
      const { valid, normalizedUrl } = validateProductUrl(input.productUrl);
      if (!valid) {
        throw new AppError(400, 'INVALID_URL', `Invalid URL for ${input.platform}.`);
      }
      const tracked = buildAffiliateUrl(input.platform, normalizedUrl);
      const existing = item.offers.find((o) => o.platform === input.platform);
      const mrp = Math.max(input.mrpInr ?? Math.round(input.priceInr * 1.25), input.priceInr);

      if (existing) {
        existing.productUrl = normalizedUrl;
        existing.affiliateUrl = tracked;
        existing.priceInr = input.priceInr;
        existing.mrpInr = mrp;
        existing.availableSizes = [...input.availableSizes];
        existing.inStock = input.inStock;
        if (input.deliveryEstimate) existing.deliveryEstimate = input.deliveryEstimate;
        existing.lastCheckedAt = nowIso;
        existing.updatedAt = nowIso;
      } else {
        item.offers.push({
          id: `offer-${item.id}-${input.platform.toLowerCase()}`,
          clothingItemId: item.id,
          platform: input.platform,
          priceInr: input.priceInr,
          mrpInr: mrp,
          availableSizes: [...input.availableSizes],
          productUrl: normalizedUrl,
          affiliateUrl: tracked,
          inStock: input.inStock,
          deliveryEstimate: input.deliveryEstimate || '2-4 days',
          lastCheckedAt: nowIso,
          updatedAt: nowIso,
        });
      }
    }

    const era = this.eras.find((e) => e.id === item.eraId);
    return { ...item, era };
  }

  async syncAllOffers() {
    const nowIso = new Date().toISOString();
    let syncedOffersCount = 0;
    let validUrlsCount = 0;
    let invalidUrlsCount = 0;

    for (const item of this.items) {
      for (const offer of item.offers) {
        syncedOffersCount += 1;
        const base = offer.productUrl || extractBaseProductUrl(offer.affiliateUrl);
        const { valid, normalizedUrl } = validateProductUrl(base);
        if (valid) {
          validUrlsCount += 1;
          offer.productUrl = normalizedUrl;
          offer.affiliateUrl = buildAffiliateUrl(offer.platform, normalizedUrl);
        } else {
          invalidUrlsCount += 1;
        }
        offer.lastCheckedAt = nowIso;
      }
    }

    return {
      syncedOffersCount,
      validUrlsCount,
      invalidUrlsCount,
      itemsEvaluated: this.items.length,
      syncedAt: nowIso,
    };
  }

  async listCart(userId: string): Promise<CartItemRecord[]> {
    await this.ensureUser(userId);
    return this.state.cartItems
      .filter((c) => c.userId === userId)
      .map((c) => this.hydrateCartItem(c));
  }

  private unequipCategoryConflict(userId: string, category: ClothingCategory, keepItemId: string) {
    for (const c of this.state.cartItems) {
      if (c.userId !== userId || c.clothingItemId === keepItemId || !c.isEquippedOnMannequin) {
        continue;
      }
      const catalogItem = this.items.find((i) => i.id === c.clothingItemId);
      if (catalogItem?.category === category) {
        c.isEquippedOnMannequin = false;
      }
    }
  }

  async addToCart(
    userId: string,
    input: { clothingItemId: string; selectedSize?: ClothingSize; isEquippedOnMannequin?: boolean }
  ): Promise<CartItemRecord[]> {
    await this.ensureUser(userId);
    const catalogItem = this.items.find((i) => i.id === input.clothingItemId);
    if (!catalogItem) {
      throw new AppError(404, 'ITEM_NOT_FOUND', 'Clothing item not found.');
    }

    const equip = input.isEquippedOnMannequin ?? true;
    if (equip) {
      this.unequipCategoryConflict(userId, catalogItem.category, catalogItem.id);
    }

    const now = new Date().toISOString();
    const existing = this.state.cartItems.find(
      (c) => c.userId === userId && c.clothingItemId === catalogItem.id
    );

    if (existing) {
      if (input.selectedSize) existing.selectedSize = input.selectedSize;
      if (input.isEquippedOnMannequin !== undefined) {
        existing.isEquippedOnMannequin = input.isEquippedOnMannequin;
      }
      existing.updatedAt = now;
    } else {
      this.state.cartItems.push({
        id: `cart-${crypto.randomUUID().slice(0, 10)}`,
        userId,
        clothingItemId: catalogItem.id,
        selectedSize: input.selectedSize || 'M',
        isEquippedOnMannequin: equip,
        quantity: 1,
        createdAt: now,
        updatedAt: now,
      });
    }

    this.persistState();
    return this.listCart(userId);
  }

  async bulkAddToCart(
    userId: string,
    items: Array<{ clothingItemId: string; selectedSize?: ClothingSize; isEquippedOnMannequin?: boolean }>
  ): Promise<CartItemRecord[]> {
    await this.ensureUser(userId);
    for (const entry of items) {
      const catalogItem = this.items.find((i) => i.id === entry.clothingItemId);
      if (!catalogItem) continue;

      const equip = entry.isEquippedOnMannequin ?? true;
      if (equip) {
        this.unequipCategoryConflict(userId, catalogItem.category, catalogItem.id);
      }

      const now = new Date().toISOString();
      const existing = this.state.cartItems.find(
        (c) => c.userId === userId && c.clothingItemId === catalogItem.id
      );

      if (existing) {
        if (entry.selectedSize) existing.selectedSize = entry.selectedSize;
        existing.isEquippedOnMannequin = equip;
        existing.updatedAt = now;
      } else {
        this.state.cartItems.push({
          id: `cart-${crypto.randomUUID().slice(0, 10)}`,
          userId,
          clothingItemId: catalogItem.id,
          selectedSize: entry.selectedSize || 'M',
          isEquippedOnMannequin: equip,
          quantity: 1,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    this.persistState();
    return this.listCart(userId);
  }

  async updateCartItem(
    userId: string,
    itemIdOrClothingId: string,
    input: { selectedSize?: ClothingSize; isEquippedOnMannequin?: boolean; quantity?: number }
  ): Promise<CartItemRecord[]> {
    await this.ensureUser(userId);
    const target = this.state.cartItems.find(
      (c) =>
        c.userId === userId &&
        (c.id === itemIdOrClothingId || c.clothingItemId === itemIdOrClothingId)
    );
    if (!target) {
      throw new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item not found.');
    }

    const catalogItem = this.items.find((i) => i.id === target.clothingItemId);
    if (input.isEquippedOnMannequin === true && catalogItem) {
      this.unequipCategoryConflict(userId, catalogItem.category, catalogItem.id);
    }

    if (input.selectedSize !== undefined) target.selectedSize = input.selectedSize;
    if (input.isEquippedOnMannequin !== undefined) {
      target.isEquippedOnMannequin = input.isEquippedOnMannequin;
    }
    if (input.quantity !== undefined) target.quantity = Math.max(1, input.quantity);
    target.updatedAt = new Date().toISOString();

    this.persistState();
    return this.listCart(userId);
  }

  async removeCartItem(userId: string, itemIdOrClothingId: string): Promise<CartItemRecord[]> {
    await this.ensureUser(userId);
    const idx = this.state.cartItems.findIndex(
      (c) =>
        c.userId === userId &&
        (c.id === itemIdOrClothingId || c.clothingItemId === itemIdOrClothingId)
    );
    if (idx === -1) {
      throw new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item not found.');
    }
    this.state.cartItems.splice(idx, 1);
    this.persistState();
    return this.listCart(userId);
  }

  async clearCart(userId: string): Promise<CartItemRecord[]> {
    await this.ensureUser(userId);
    this.state.cartItems = this.state.cartItems.filter((c) => c.userId !== userId);
    this.persistState();
    return [];
  }
}
