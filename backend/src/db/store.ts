import { env } from '../config/env';
import {
  CartItemRecord,
  ClothingCategory,
  ClothingItemRecord,
  ClothingSize,
  EraRecord,
  Gender,
  ItemGender,
  MannequinProfileRecord,
  OccasionTag,
  PlatformName,
  PriceComparisonResult,
  ProductOfferRecord,
  UserRecord,
} from '../types/models';
import {
  buildAffiliateUrl,
  extractBaseProductUrl,
  validateProductUrl,
} from '../utils/affiliate';
import { compareOffersForSize } from '../utils/comparison';
import { AppError, getDefaultMeasurementsForGender, MAX_PROFILES_PER_USER } from './defaults';
import {
  CreateProfileInput,
  ItemFilterQuery,
  ManageOfferInput,
  MemoryStore,
  UpdateProfileInput,
} from './memoryStore';
import { getPrismaClient } from './prismaClient';

export interface DataStore {
  mode: 'memory' | 'postgresql';
  ensureUser(userId: string): Promise<UserRecord>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(userId: string): Promise<UserRecord | null>;
  syncGoogleUser(input: {
    email: string;
    name?: string;
    avatarUrl?: string | null;
    mergeFromUserId?: string;
  }): Promise<{
    user: UserRecord;
    profiles: MannequinProfileRecord[];
    cart: CartItemRecord[];
    needsOnboarding: boolean;
  }>;
  createUserWithDefaultProfile(input: {
    email: string;
    name: string;
    gender: Gender;
    mergeFromUserId?: string;
  }): Promise<{ user: UserRecord; profiles: MannequinProfileRecord[] }>;
  listEras(): Promise<Array<EraRecord & { itemCount: number }>>;
  getEraBySlug(
    slug: string,
    filters?: ItemFilterQuery
  ): Promise<{ era: EraRecord; items: Array<ClothingItemRecord & { era: EraRecord }> }>;
  listItems(filters?: ItemFilterQuery): Promise<Array<ClothingItemRecord & { era: EraRecord }>>;
  listProfiles(userId: string): Promise<MannequinProfileRecord[]>;
  createProfile(userId: string, input: CreateProfileInput): Promise<MannequinProfileRecord>;
  updateProfile(
    userId: string,
    profileId: string,
    input: UpdateProfileInput
  ): Promise<MannequinProfileRecord>;
  deleteProfile(
    userId: string,
    profileId: string
  ): Promise<{ deletedId: string; remaining: MannequinProfileRecord[] }>;
  listCart(userId: string): Promise<CartItemRecord[]>;
  addToCart(
    userId: string,
    input: { clothingItemId: string; selectedSize?: ClothingSize; isEquippedOnMannequin?: boolean }
  ): Promise<CartItemRecord[]>;
  bulkAddToCart(
    userId: string,
    items: Array<{ clothingItemId: string; selectedSize?: ClothingSize; isEquippedOnMannequin?: boolean }>
  ): Promise<CartItemRecord[]>;
  updateCartItem(
    userId: string,
    itemIdOrClothingId: string,
    input: { selectedSize?: ClothingSize; isEquippedOnMannequin?: boolean; quantity?: number }
  ): Promise<CartItemRecord[]>;
  removeCartItem(userId: string, itemIdOrClothingId: string): Promise<CartItemRecord[]>;
  clearCart(userId: string): Promise<CartItemRecord[]>;
  compareItemOffers(
    clothingItemId: string,
    size: ClothingSize
  ): Promise<PriceComparisonResult & { item: ClothingItemRecord & { era?: EraRecord } }>;
  upsertItemOffers(
    clothingItemId: string,
    offers: ManageOfferInput[]
  ): Promise<ClothingItemRecord & { era?: EraRecord }>;
  syncAllOffers(): Promise<{
    syncedOffersCount: number;
    validUrlsCount: number;
    invalidUrlsCount: number;
    itemsEvaluated: number;
    syncedAt: string;
  }>;
}

class PrismaDataStore implements DataStore {
  mode: 'postgresql' = 'postgresql';
  private prisma = getPrismaClient();

  private mapUser(u: {
    id: string;
    email: string;
    name: string;
    gender: string | null;
    avatarUrl: string | null;
    authProvider: string;
    onboardingCompleted: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): UserRecord {
    return {
      ...u,
      gender: (u.gender as Gender | null) ?? null,
      createdAt: u.createdAt.toISOString(),
      updatedAt: u.updatedAt.toISOString(),
    };
  }

  private mapProfile(p: {
    id: string;
    userId: string;
    profileName: string;
    heightCm: number;
    chestCm: number;
    waistCm: number;
    hipsCm: number;
    shouldersCm: number;
    isDefault: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): MannequinProfileRecord {
    return {
      ...p,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    };
  }

  async ensureUser(userId: string): Promise<UserRecord> {
    const existing = await this.prisma.user.findUnique({ where: { id: userId } });
    if (existing) return this.mapUser(existing);

    if (userId === 'user-demo') {
      const created = await this.prisma.user.upsert({
        where: { email: 'demo@erafit.in' },
        update: {},
        create: {
          id: 'user-demo',
          email: 'demo@erafit.in',
          name: 'Aarav Sharma',
          gender: 'Male',
          authProvider: 'google_mock',
          onboardingCompleted: true,
          mannequinProfiles: {
            create: [
              {
                id: 'profile-demo-1',
                profileName: 'Everyday Campus Fit',
                heightCm: 175,
                chestCm: 98,
                waistCm: 82,
                hipsCm: 96,
                shouldersCm: 46,
                isDefault: true,
              },
              {
                id: 'profile-demo-2',
                profileName: 'Festive & Ethnic Layering',
                heightCm: 176,
                chestCm: 102,
                waistCm: 85,
                hipsCm: 98,
                shouldersCm: 47.5,
                isDefault: false,
              },
            ],
          },
        },
      });
      return this.mapUser(created);
    }

    if (userId.startsWith('guest-')) {
      const defaults = getDefaultMeasurementsForGender('Other');
      try {
        const created = await this.prisma.user.create({
          data: {
            id: userId,
            email: `${userId}@guest.erafit.local`,
            name: 'Guest Stylist',
            gender: 'Other',
            authProvider: 'guest',
            onboardingCompleted: true,
            mannequinProfiles: {
              create: {
                profileName: 'Default Studio Fit',
                ...defaults,
                isDefault: true,
              },
            },
          },
        });
        return this.mapUser(created);
      } catch (err) {
        // Handle concurrent first-load requests (/api/auth/me + /api/cart) gracefully
        const raced = await this.prisma.user.findUnique({ where: { id: userId } });
        if (raced) return this.mapUser(raced);
        throw err;
      }
    }

    throw new AppError(404, 'USER_NOT_FOUND', 'User session not found.');
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    return user ? this.mapUser(user) : null;
  }

  async findUserById(userId: string): Promise<UserRecord | null> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    return user ? this.mapUser(user) : null;
  }

  private async mergeGuestCart(targetUserId: string, mergeFromUserId?: string) {
    if (!mergeFromUserId || !mergeFromUserId.startsWith('guest-') || mergeFromUserId === targetUserId) {
      return;
    }
    const guestItems = await this.prisma.cartItem.findMany({
      where: { userId: mergeFromUserId },
    });
    for (const gi of guestItems) {
      await this.prisma.cartItem.upsert({
        where: {
          userId_clothingItemId: {
            userId: targetUserId,
            clothingItemId: gi.clothingItemId,
          },
        },
        update: {},
        create: {
          userId: targetUserId,
          clothingItemId: gi.clothingItemId,
          selectedSize: gi.selectedSize,
          isEquippedOnMannequin: gi.isEquippedOnMannequin,
          quantity: gi.quantity,
        },
      });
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
    let existing = await this.prisma.user.findUnique({ where: { email: normalizedEmail } });

    if (!existing) {
      const defaults = getDefaultMeasurementsForGender('Other');
      existing = await this.prisma.user.create({
        data: {
          email: normalizedEmail,
          name: (input.name || '').trim(),
          gender: null,
          avatarUrl: input.avatarUrl ?? null,
          authProvider: 'google',
          onboardingCompleted: false,
          mannequinProfiles: {
            create: {
              profileName: 'Default Studio Fit',
              ...defaults,
              isDefault: true,
            },
          },
        },
      });
    } else if (
      (input.avatarUrl && !existing.avatarUrl) ||
      (input.name && !existing.name.trim())
    ) {
      existing = await this.prisma.user.update({
        where: { id: existing.id },
        data: {
          avatarUrl: existing.avatarUrl || input.avatarUrl || undefined,
          name: existing.name.trim() ? existing.name : (input.name || '').trim(),
        },
      });
    }

    await this.mergeGuestCart(existing.id, input.mergeFromUserId);

    const user = this.mapUser(existing);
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
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { mannequinProfiles: true },
    });
    const defaults = getDefaultMeasurementsForGender(input.gender);

    if (existing) {
      const wasIncomplete = !existing.onboardingCompleted;
      const updated = await this.prisma.user.update({
        where: { id: existing.id },
        data: {
          name: input.name.trim(),
          gender: input.gender,
          onboardingCompleted: true,
        },
      });

      if (existing.mannequinProfiles.length === 0) {
        await this.prisma.mannequinProfile.create({
          data: {
            userId: updated.id,
            profileName: `${input.name.trim().split(' ')[0]}'s Fit`,
            ...defaults,
            isDefault: true,
          },
        });
      } else if (wasIncomplete && existing.mannequinProfiles.length === 1) {
        await this.prisma.mannequinProfile.update({
          where: { id: existing.mannequinProfiles[0].id },
          data: {
            profileName: `${input.name.trim().split(' ')[0]}'s Fit`,
            ...defaults,
          },
        });
      }

      await this.mergeGuestCart(updated.id, input.mergeFromUserId);
      return { user: this.mapUser(updated), profiles: await this.listProfiles(updated.id) };
    }

    const created = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        name: input.name.trim(),
        gender: input.gender,
        authProvider: 'google',
        onboardingCompleted: true,
        mannequinProfiles: {
          create: {
            profileName: `${input.name.trim().split(' ')[0]}'s Fit`,
            ...defaults,
            isDefault: true,
          },
        },
      },
      include: { mannequinProfiles: true },
    });

    await this.mergeGuestCart(created.id, input.mergeFromUserId);

    return {
      user: this.mapUser(created),
      profiles: created.mannequinProfiles.map((p) => this.mapProfile(p)),
    };
  }

  async listEras(): Promise<Array<EraRecord & { itemCount: number }>> {
    const eras = await this.prisma.era.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { clothingItems: true } } },
    });
    return eras.map((e) => ({
      id: e.id,
      slug: e.slug,
      name: e.name,
      decadeLabel: e.decadeLabel,
      tagline: e.tagline,
      historySummary: e.historySummary,
      culturalNotes: e.culturalNotes,
      keySilhouettes: e.keySilhouettes,
      colorPalette: e.colorPalette,
      sortOrder: e.sortOrder,
      itemCount: e._count.clothingItems,
    }));
  }

  async getEraBySlug(slug: string, filters?: ItemFilterQuery) {
    const era = await this.prisma.era.findUnique({ where: { slug: slug.toLowerCase() } });
    if (!era) {
      throw new AppError(404, 'ERA_NOT_FOUND', `Era '${slug}' not found.`);
    }
    const items = await this.listItems({ ...filters, era: era.slug });
    return { era, items };
  }

  private mapOffer(o: {
    id: string;
    clothingItemId: string;
    platform: string;
    priceInr: number;
    mrpInr: number;
    availableSizes: string[];
    productUrl: string | null;
    affiliateUrl: string;
    inStock: boolean;
    deliveryEstimate: string;
    lastCheckedAt: Date;
    updatedAt: Date;
  }): ProductOfferRecord {
    const base = o.productUrl || extractBaseProductUrl(o.affiliateUrl);
    let tracked = o.affiliateUrl;
    try {
      tracked = buildAffiliateUrl(o.platform, base);
    } catch {
      // Keep stored affiliateUrl if URL cannot be parsed
    }
    return {
      id: o.id,
      clothingItemId: o.clothingItemId,
      platform: o.platform as PlatformName,
      priceInr: o.priceInr,
      mrpInr: o.mrpInr,
      availableSizes: o.availableSizes as ClothingSize[],
      productUrl: base,
      affiliateUrl: tracked,
      inStock: o.inStock,
      deliveryEstimate: o.deliveryEstimate,
      lastCheckedAt: o.lastCheckedAt.toISOString(),
      updatedAt: o.updatedAt.toISOString(),
    };
  }

  async listItems(filters: ItemFilterQuery = {}): Promise<Array<ClothingItemRecord & { era: EraRecord }>> {
    const all = await this.prisma.clothingItem.findMany({
      include: { era: true, offers: true },
    });

    const mapped = all.map((item) => ({
      id: item.id,
      eraId: item.eraId,
      eraSlug: item.era.slug,
      name: item.name,
      category: item.category as ClothingCategory,
      gender: item.gender as ItemGender,
      occasions: item.occasions as OccasionTag[],
      description: item.description,
      fabric: item.fabric,
      colorHex: item.colorHex,
      secondaryColorHex: item.secondaryColorHex,
      styleVariant: item.styleVariant,
      imageUrl: item.imageUrl,
      era: item.era,
      offers: item.offers.map((o) => this.mapOffer(o)),
    }));

    const categoryOrder: Record<ClothingCategory, number> = {
      Hat: 1,
      Top: 2,
      Outerwear: 3,
      Bottom: 4,
      Socks: 5,
      Shoes: 6,
    };

    return mapped
      .filter((item) => {
        if (filters.era && filters.era !== 'all' && item.era.slug !== filters.era.toLowerCase()) {
          return false;
        }
        if (filters.gender && filters.gender !== 'All') {
          const g = filters.gender.toLowerCase();
          if (item.gender.toLowerCase() !== g && item.gender !== 'Unisex') return false;
        }
        if (
          filters.category &&
          filters.category !== 'All' &&
          item.category.toLowerCase() !== filters.category.toLowerCase()
        ) {
          return false;
        }
        if (filters.occasion && filters.occasion !== 'All') {
          const occ = filters.occasion.toLowerCase();
          if (!item.occasions.some((tag) => tag.toLowerCase().includes(occ))) return false;
        }
        if (filters.search && filters.search.trim()) {
          const q = filters.search.trim().toLowerCase();
          if (
            !item.name.toLowerCase().includes(q) &&
            !item.description.toLowerCase().includes(q) &&
            !item.fabric.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => categoryOrder[a.category] - categoryOrder[b.category]);
  }

  async listProfiles(userId: string): Promise<MannequinProfileRecord[]> {
    await this.ensureUser(userId);
    const profiles = await this.prisma.mannequinProfile.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    });
    return profiles.map((p) => this.mapProfile(p));
  }

  async createProfile(userId: string, input: CreateProfileInput): Promise<MannequinProfileRecord> {
    await this.ensureUser(userId);
    const count = await this.prisma.mannequinProfile.count({ where: { userId } });
    if (count >= MAX_PROFILES_PER_USER) {
      throw new AppError(
        400,
        'MAX_PROFILES_REACHED',
        `Maximum of ${MAX_PROFILES_PER_USER} mannequin measurement profiles allowed per account.`
      );
    }

    const shouldBeDefault = input.isDefault || count === 0;
    if (shouldBeDefault) {
      await this.prisma.mannequinProfile.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }

    const created = await this.prisma.mannequinProfile.create({
      data: {
        userId,
        profileName: input.profileName.trim(),
        heightCm: input.heightCm,
        chestCm: input.chestCm,
        waistCm: input.waistCm,
        hipsCm: input.hipsCm,
        shouldersCm: input.shouldersCm,
        isDefault: shouldBeDefault,
      },
    });
    return this.mapProfile(created);
  }

  async updateProfile(
    userId: string,
    profileId: string,
    input: UpdateProfileInput
  ): Promise<MannequinProfileRecord> {
    await this.ensureUser(userId);
    const existing = await this.prisma.mannequinProfile.findFirst({
      where: { id: profileId, userId },
    });
    if (!existing) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'Mannequin profile not found.');
    }

    if (input.isDefault) {
      await this.prisma.mannequinProfile.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }

    const updated = await this.prisma.mannequinProfile.update({
      where: { id: profileId },
      data: {
        profileName: input.profileName?.trim(),
        heightCm: input.heightCm,
        chestCm: input.chestCm,
        waistCm: input.waistCm,
        hipsCm: input.hipsCm,
        shouldersCm: input.shouldersCm,
        isDefault: input.isDefault,
      },
    });
    return this.mapProfile(updated);
  }

  async deleteProfile(userId: string, profileId: string) {
    await this.ensureUser(userId);
    const existing = await this.prisma.mannequinProfile.findFirst({
      where: { id: profileId, userId },
    });
    if (!existing) {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'Mannequin profile not found.');
    }

    await this.prisma.mannequinProfile.delete({ where: { id: profileId } });
    const remaining = await this.listProfiles(userId);
    if (existing.isDefault && remaining.length > 0) {
      await this.prisma.mannequinProfile.update({
        where: { id: remaining[0].id },
        data: { isDefault: true },
      });
      remaining[0].isDefault = true;
    }
    return { deletedId: profileId, remaining };
  }

  async listCart(userId: string): Promise<CartItemRecord[]> {
    await this.ensureUser(userId);
    const rows = await this.prisma.cartItem.findMany({
      where: { userId },
      include: {
        clothingItem: {
          include: { era: true, offers: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return rows.map((row) => {
      const offers = row.clothingItem.offers.map((o) => this.mapOffer(o));
      const selectedSize = row.selectedSize as ClothingSize;
      const priceComparison = compareOffersForSize(row.clothingItem.id, offers, selectedSize);

      return {
        id: row.id,
        userId: row.userId,
        clothingItemId: row.clothingItemId,
        selectedSize,
        isEquippedOnMannequin: row.isEquippedOnMannequin,
        quantity: row.quantity,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        clothingItem: {
          id: row.clothingItem.id,
          eraId: row.clothingItem.eraId,
          eraSlug: row.clothingItem.era.slug,
          name: row.clothingItem.name,
          category: row.clothingItem.category as ClothingCategory,
          gender: row.clothingItem.gender as ItemGender,
          occasions: row.clothingItem.occasions as OccasionTag[],
          description: row.clothingItem.description,
          fabric: row.clothingItem.fabric,
          colorHex: row.clothingItem.colorHex,
          secondaryColorHex: row.clothingItem.secondaryColorHex,
          styleVariant: row.clothingItem.styleVariant,
          imageUrl: row.clothingItem.imageUrl,
          era: row.clothingItem.era,
          offers,
        },
        priceComparison,
      };
    });
  }

  private async unequipCategoryConflict(userId: string, category: string, keepItemId: string) {
    const conflicting = await this.prisma.cartItem.findMany({
      where: {
        userId,
        isEquippedOnMannequin: true,
        clothingItemId: { not: keepItemId },
        clothingItem: { category },
      },
    });
    if (conflicting.length > 0) {
      await this.prisma.cartItem.updateMany({
        where: { id: { in: conflicting.map((c) => c.id) } },
        data: { isEquippedOnMannequin: false },
      });
    }
  }

  async addToCart(
    userId: string,
    input: { clothingItemId: string; selectedSize?: ClothingSize; isEquippedOnMannequin?: boolean }
  ): Promise<CartItemRecord[]> {
    await this.ensureUser(userId);
    const item = await this.prisma.clothingItem.findUnique({
      where: { id: input.clothingItemId },
    });
    if (!item) {
      throw new AppError(404, 'ITEM_NOT_FOUND', 'Clothing item not found.');
    }

    const equip = input.isEquippedOnMannequin ?? true;
    if (equip) {
      await this.unequipCategoryConflict(userId, item.category, item.id);
    }

    await this.prisma.cartItem.upsert({
      where: {
        userId_clothingItemId: { userId, clothingItemId: item.id },
      },
      update: {
        selectedSize: input.selectedSize,
        isEquippedOnMannequin: input.isEquippedOnMannequin,
      },
      create: {
        userId,
        clothingItemId: item.id,
        selectedSize: input.selectedSize || 'M',
        isEquippedOnMannequin: equip,
      },
    });
    return this.listCart(userId);
  }

  async bulkAddToCart(
    userId: string,
    items: Array<{ clothingItemId: string; selectedSize?: ClothingSize; isEquippedOnMannequin?: boolean }>
  ): Promise<CartItemRecord[]> {
    for (const entry of items) {
      await this.addToCart(userId, entry);
    }
    return this.listCart(userId);
  }

  async updateCartItem(
    userId: string,
    itemIdOrClothingId: string,
    input: { selectedSize?: ClothingSize; isEquippedOnMannequin?: boolean; quantity?: number }
  ): Promise<CartItemRecord[]> {
    await this.ensureUser(userId);
    const existing = await this.prisma.cartItem.findFirst({
      where: {
        userId,
        OR: [{ id: itemIdOrClothingId }, { clothingItemId: itemIdOrClothingId }],
      },
      include: { clothingItem: true },
    });
    if (!existing) {
      throw new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item not found.');
    }

    if (input.isEquippedOnMannequin === true) {
      await this.unequipCategoryConflict(userId, existing.clothingItem.category, existing.clothingItemId);
    }

    await this.prisma.cartItem.update({
      where: { id: existing.id },
      data: {
        selectedSize: input.selectedSize,
        isEquippedOnMannequin: input.isEquippedOnMannequin,
        quantity: input.quantity ? Math.max(1, input.quantity) : undefined,
      },
    });
    return this.listCart(userId);
  }

  async removeCartItem(userId: string, itemIdOrClothingId: string): Promise<CartItemRecord[]> {
    await this.ensureUser(userId);
    const existing = await this.prisma.cartItem.findFirst({
      where: {
        userId,
        OR: [{ id: itemIdOrClothingId }, { clothingItemId: itemIdOrClothingId }],
      },
    });
    if (!existing) {
      throw new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item not found.');
    }
    await this.prisma.cartItem.delete({ where: { id: existing.id } });
    return this.listCart(userId);
  }

  async clearCart(userId: string): Promise<CartItemRecord[]> {
    await this.ensureUser(userId);
    await this.prisma.cartItem.deleteMany({ where: { userId } });
    return [];
  }

  async compareItemOffers(
    clothingItemId: string,
    size: ClothingSize
  ): Promise<PriceComparisonResult & { item: ClothingItemRecord & { era?: EraRecord } }> {
    const item = await this.prisma.clothingItem.findUnique({
      where: { id: clothingItemId },
      include: { era: true, offers: true },
    });
    if (!item) {
      throw new AppError(404, 'ITEM_NOT_FOUND', 'Clothing item not found.');
    }

    const offers = item.offers.map((o) => this.mapOffer(o));
    const comparison = compareOffersForSize(item.id, offers, size);

    return {
      ...comparison,
      item: {
        id: item.id,
        eraId: item.eraId,
        eraSlug: item.era.slug,
        name: item.name,
        category: item.category as ClothingCategory,
        gender: item.gender as ItemGender,
        occasions: item.occasions as OccasionTag[],
        description: item.description,
        fabric: item.fabric,
        colorHex: item.colorHex,
        secondaryColorHex: item.secondaryColorHex,
        styleVariant: item.styleVariant,
        imageUrl: item.imageUrl,
        era: item.era,
        offers,
      },
    };
  }

  async upsertItemOffers(
    clothingItemId: string,
    offers: ManageOfferInput[]
  ): Promise<ClothingItemRecord & { era?: EraRecord }> {
    const item = await this.prisma.clothingItem.findUnique({
      where: { id: clothingItemId },
      include: { era: true, offers: true },
    });
    if (!item) {
      throw new AppError(404, 'ITEM_NOT_FOUND', 'Clothing item not found.');
    }

    const now = new Date();
    for (const input of offers) {
      const { valid, normalizedUrl } = validateProductUrl(input.productUrl);
      if (!valid) {
        throw new AppError(400, 'INVALID_URL', `Invalid URL for ${input.platform}.`);
      }
      const tracked = buildAffiliateUrl(input.platform, normalizedUrl);
      const mrp = Math.max(input.mrpInr ?? Math.round(input.priceInr * 1.25), input.priceInr);
      const existing = await this.prisma.productOffer.findFirst({
        where: {
          clothingItemId,
          platform: { equals: input.platform, mode: 'insensitive' },
        },
      });

      if (existing) {
        await this.prisma.productOffer.update({
          where: { id: existing.id },
          data: {
            platform: input.platform,
            productUrl: normalizedUrl,
            affiliateUrl: tracked,
            priceInr: input.priceInr,
            mrpInr: mrp,
            availableSizes: input.availableSizes,
            inStock: input.inStock,
            deliveryEstimate: input.deliveryEstimate || existing.deliveryEstimate,
            lastCheckedAt: now,
          },
        });
      } else {
        await this.prisma.productOffer.create({
          data: {
            id: `offer-${clothingItemId}-${input.platform.toLowerCase()}`,
            clothingItemId,
            platform: input.platform,
            productUrl: normalizedUrl,
            affiliateUrl: tracked,
            priceInr: input.priceInr,
            mrpInr: mrp,
            availableSizes: input.availableSizes,
            inStock: input.inStock,
            deliveryEstimate: input.deliveryEstimate || '2-4 days',
            lastCheckedAt: now,
          },
        });
      }
    }

    const refreshed = await this.prisma.clothingItem.findUnique({
      where: { id: clothingItemId },
      include: { era: true, offers: true },
    });
    const updatedOffers = (refreshed?.offers || []).map((o) => this.mapOffer(o));
    return {
      id: item.id,
      eraId: item.eraId,
      eraSlug: item.era.slug,
      name: item.name,
      category: item.category as ClothingCategory,
      gender: item.gender as ItemGender,
      occasions: item.occasions as OccasionTag[],
      description: item.description,
      fabric: item.fabric,
      colorHex: item.colorHex,
      secondaryColorHex: item.secondaryColorHex,
      styleVariant: item.styleVariant,
      imageUrl: item.imageUrl,
      era: item.era,
      offers: updatedOffers,
    };
  }

  async syncAllOffers() {
    const now = new Date();
    const allOffers = await this.prisma.productOffer.findMany();
    const itemCount = await this.prisma.clothingItem.count();

    let validUrlsCount = 0;
    let invalidUrlsCount = 0;

    // Update in parallel batches of 20 for fast Supabase round trips
    const chunkSize = 20;
    for (let i = 0; i < allOffers.length; i += chunkSize) {
      const chunk = allOffers.slice(i, i + chunkSize);
      await Promise.all(
        chunk.map((offer) => {
          const base = offer.productUrl || extractBaseProductUrl(offer.affiliateUrl);
          const { valid, normalizedUrl } = validateProductUrl(base);
          let nextAffiliate = offer.affiliateUrl;
          if (valid) {
            validUrlsCount += 1;
            nextAffiliate = buildAffiliateUrl(offer.platform, normalizedUrl);
          } else {
            invalidUrlsCount += 1;
          }
          return this.prisma.productOffer.update({
            where: { id: offer.id },
            data: {
              productUrl: valid ? normalizedUrl : offer.productUrl,
              affiliateUrl: nextAffiliate,
              lastCheckedAt: now,
            },
          });
        })
      );
    }

    return {
      syncedOffersCount: allOffers.length,
      validUrlsCount,
      invalidUrlsCount,
      itemsEvaluated: itemCount,
      syncedAt: now.toISOString(),
    };
  }
}

class MemoryDataStoreAdapter extends MemoryStore implements DataStore {
  mode: 'memory' = 'memory';
}

let activeStore: DataStore | null = null;

export async function initDataStore(): Promise<DataStore> {
  if (activeStore) return activeStore;

  if (!env.useMockDb && env.databaseUrl) {
    try {
      const prismaStore = new PrismaDataStore();
      await getPrismaClient().$queryRaw`SELECT 1`;
      console.log('[EraFit DB] Connected to PostgreSQL via Prisma.');
      activeStore = prismaStore;
      return activeStore;
    } catch (err) {
      console.warn(
        '[EraFit DB] PostgreSQL unavailable, falling back to Phase 1 JSON-backed MemoryStore:',
        (err as Error).message
      );
    }
  } else {
    console.log('[EraFit DB] Running in Phase 1 zero-setup MemoryStore mode (USE_MOCK_DB=true).');
  }

  activeStore = new MemoryDataStoreAdapter();
  return activeStore;
}

export async function getDataStore(): Promise<DataStore> {
  return initDataStore();
}
