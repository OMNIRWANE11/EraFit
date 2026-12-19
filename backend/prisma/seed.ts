import '../src/config/env';
import {
  ModelCategory,
  ModelSourceType,
  Prisma,
  PrismaClient,
  SkinUndertone,
} from '@prisma/client';
import { SEED_ERAS, SEED_ITEMS } from '../src/data/seedData';
import {
  AnatomyMeasurementsInput,
  buildIndianSizeChart,
  computeAnatomyProfile,
  inferColorTemperature,
} from '../src/utils/fitEngine';

const prisma = new PrismaClient();

interface PresetModelSeed extends AnatomyMeasurementsInput {
  id: string;
  name: string;
  category: ModelCategory;
  isDefault: boolean;
  ethnicity: string;
  ageBracket: string;
  skinTone: string;
  undertone: SkinUndertone;
  hairColor: string;
  hairStyle: string;
  facialHair: string | null;
  glasses: string | null;
  extraNotes: string;
  baseImageUrl: string;
  turnaroundImageUrl: string;
}

const PRESET_MODELS: PresetModelSeed[] = [
  // 4 Diverse Indian Female Presets (5'2" to 5'8")
  {
    id: 'preset-in-f-1',
    name: 'Ananya Iyer',
    category: ModelCategory.FEMALE,
    isDefault: true,
    ethnicity: 'South Indian',
    ageBracket: 'Early 20s',
    skinTone: 'Warm Golden Dusky',
    undertone: SkinUndertone.WARM,
    hairColor: 'Jet Black',
    hairStyle: 'Long Wavy Layers',
    facialHair: null,
    glasses: null,
    extraNotes: 'Petite editorial poise tailored for retro sarees, cropped knits & high-rise fits.',
    heightCm: 158,
    weightKg: 49,
    chestCm: 84,
    waistCm: 65,
    hipsCm: 90,
    shoulderCm: 36,
    baseImageUrl:
      'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=768&h=1024&q=85',
    turnaroundImageUrl:
      'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=768&h=1024&q=85',
  },
  {
    id: 'preset-in-f-2',
    name: 'Meera Nair',
    category: ModelCategory.FEMALE,
    isDefault: false,
    ethnicity: 'Indian',
    ageBracket: 'Mid 20s',
    skinTone: 'Medium Wheatish',
    undertone: SkinUndertone.NEUTRAL,
    hairColor: 'Espresso Brown',
    hairStyle: 'Sleek Shoulder Lob',
    facialHair: null,
    glasses: 'Thin Tortoiseshell Frames',
    extraNotes: 'Toned athletic silhouette built for structured blazers & draped tops.',
    heightCm: 166,
    weightKg: 57,
    chestCm: 90,
    waistCm: 70,
    hipsCm: 94,
    shoulderCm: 39.5,
    baseImageUrl:
      'https://images.pexels.com/photos/12579925/pexels-photo-12579925.jpeg?auto=compress&cs=tinysrgb&w=800',
    turnaroundImageUrl:
      'https://images.pexels.com/photos/12579925/pexels-photo-12579925.jpeg?auto=compress&cs=tinysrgb&w=800',
  },
  {
    id: 'preset-in-f-3',
    name: 'Zoya Siddiqui',
    category: ModelCategory.FEMALE,
    isDefault: false,
    ethnicity: 'North Indian',
    ageBracket: 'Late 20s',
    skinTone: 'Fair Ivory',
    undertone: SkinUndertone.COOL,
    hairColor: 'Dark Chestnut',
    hairStyle: 'Soft Curtain Waves',
    facialHair: null,
    glasses: null,
    extraNotes: 'Curvy pear silhouette highlighting high-rise flares & statement blouses.',
    heightCm: 163,
    weightKg: 67,
    chestCm: 95,
    waistCm: 76,
    hipsCm: 106,
    shoulderCm: 38,
    baseImageUrl:
      'https://images.pexels.com/photos/3527049/pexels-photo-3527049.jpeg?auto=compress&cs=tinysrgb&w=800',
    turnaroundImageUrl:
      'https://images.pexels.com/photos/3527049/pexels-photo-3527049.jpeg?auto=compress&cs=tinysrgb&w=800',
  },
  {
    id: 'preset-in-f-4',
    name: 'Kavya Deshmukh',
    category: ModelCategory.FEMALE,
    isDefault: false,
    ethnicity: 'Indian',
    ageBracket: '30s',
    skinTone: 'Deep Espresso',
    undertone: SkinUndertone.WARM,
    hairColor: 'Natural Black',
    hairStyle: 'Voluminous Textured Curls',
    facialHair: null,
    glasses: null,
    extraNotes: 'Tall runway stature suited for tailored outerwear & flowing palazzo trousers.',
    heightCm: 173,
    weightKg: 67,
    chestCm: 96,
    waistCm: 81,
    hipsCm: 99,
    shoulderCm: 40,
    baseImageUrl:
      'https://images.pexels.com/photos/13204678/pexels-photo-13204678.jpeg?auto=compress&cs=tinysrgb&w=800',
    turnaroundImageUrl:
      'https://images.pexels.com/photos/13204678/pexels-photo-13204678.jpeg?auto=compress&cs=tinysrgb&w=800',
  },

  // 4 Diverse Indian Male Presets (5'7" to 6'1")
  {
    id: 'preset-in-m-1',
    name: 'Rohan Malhotra',
    category: ModelCategory.MALE,
    isDefault: true,
    ethnicity: 'North Indian',
    ageBracket: 'Mid 20s',
    skinTone: 'Medium Wheatish',
    undertone: SkinUndertone.WARM,
    hairColor: 'Natural Black',
    hairStyle: 'Textured Taper Fade',
    facialHair: 'Light Designer Stubble',
    glasses: null,
    extraNotes: 'Athletic campus-to-interview proportions with broad shoulder taper.',
    heightCm: 175,
    weightKg: 69,
    chestCm: 96,
    waistCm: 78,
    hipsCm: 93,
    shoulderCm: 46,
    baseImageUrl:
      'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=768&h=1024&q=85',
    turnaroundImageUrl:
      'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=768&h=1024&q=85',
  },
  {
    id: 'preset-in-m-2',
    name: 'Arjun Menon',
    category: ModelCategory.MALE,
    isDefault: false,
    ethnicity: 'South Indian',
    ageBracket: 'Early 20s',
    skinTone: 'Deep Espresso',
    undertone: SkinUndertone.NEUTRAL,
    hairColor: 'Jet Black',
    hairStyle: 'Messy Curly Crop',
    facialHair: 'Clean Shaven',
    glasses: 'Matte Black Round Frames',
    extraNotes: 'Lean indie build crafted for relaxed 90s flannels & boxy Y2K street tees.',
    heightCm: 170,
    weightKg: 56,
    chestCm: 89,
    waistCm: 74,
    hipsCm: 89,
    shoulderCm: 42,
    baseImageUrl:
      'https://images.unsplash.com/photo-1781106785847-9402eb0f3ab9?auto=format&fit=crop&w=768&h=1024&q=85',
    turnaroundImageUrl:
      'https://images.unsplash.com/photo-1781106785847-9402eb0f3ab9?auto=format&fit=crop&w=768&h=1024&q=85',
  },
  {
    id: 'preset-in-m-3',
    name: 'Kabir Verma',
    category: ModelCategory.MALE,
    isDefault: false,
    ethnicity: 'Indian',
    ageBracket: 'Late 20s',
    skinTone: 'Light Honey',
    undertone: SkinUndertone.COOL,
    hairColor: 'Dark Brown',
    hairStyle: 'Slick Side Part',
    facialHair: 'Trimmed Full Beard',
    glasses: null,
    extraNotes: 'Tall broad-chested silhouette tailored for power blazers & bandhgalas.',
    heightCm: 185.5,
    weightKg: 90,
    chestCm: 110,
    waistCm: 91,
    hipsCm: 103,
    shoulderCm: 49.5,
    baseImageUrl:
      'https://images.unsplash.com/photo-1772736243181-5cbf50be1b50?auto=format&fit=crop&w=768&h=1024&q=85',
    turnaroundImageUrl:
      'https://images.unsplash.com/photo-1772736243181-5cbf50be1b50?auto=format&fit=crop&w=768&h=1024&q=85',
  },
  {
    id: 'preset-in-m-4',
    name: 'Siddharth Bose',
    category: ModelCategory.MALE,
    isDefault: false,
    ethnicity: 'East Indian',
    ageBracket: '30s',
    skinTone: 'Warm Olive',
    undertone: SkinUndertone.NEUTRAL,
    hairColor: 'Natural Black',
    hairStyle: 'Classic Short Side-Swept',
    facialHair: 'Neat Moustache & Goatee',
    glasses: 'Classic Silver Wireframes',
    extraNotes: 'Tall balanced build designed for pleated chinos & Supima mandarin polos.',
    heightCm: 180,
    weightKg: 81,
    chestCm: 101,
    waistCm: 86,
    hipsCm: 99,
    shoulderCm: 45.5,
    baseImageUrl:
      'https://images.unsplash.com/photo-1780472872612-269d68330229?auto=format&fit=crop&w=768&h=1024&q=85',
    turnaroundImageUrl:
      'https://images.unsplash.com/photo-1780472872612-269d68330229?auto=format&fit=crop&w=768&h=1024&q=85',
  },
];

async function main() {
  console.log('Seeding EraFit database...');

  const eraIdBySlug = new Map<string, string>();
  for (const era of SEED_ERAS) {
    const savedEra = await prisma.era.upsert({
      where: { slug: era.slug },
      update: {
        name: era.name,
        decadeLabel: era.decadeLabel,
        tagline: era.tagline,
        historySummary: era.historySummary,
        culturalNotes: era.culturalNotes,
        keySilhouettes: era.keySilhouettes,
        colorPalette: era.colorPalette,
        sortOrder: era.sortOrder,
      },
      create: era,
    });
    eraIdBySlug.set(era.slug, savedEra.id);
  }

  // Enrich all clothing items with Indian XS-XXL size charts & color temperatures
  const enrichedItems = SEED_ITEMS.map((item) => {
    const sizeChart = buildIndianSizeChart(item.category, item.gender, item.styleVariant);
    const colorTemperature = inferColorTemperature(
      item.secondaryColorHex ? [item.colorHex, item.secondaryColorHex] : [item.colorHex]
    ) as SkinUndertone;

    return {
      id: item.id,
      eraId: (item.eraSlug && eraIdBySlug.get(item.eraSlug)) || item.eraId,
      name: item.name,
      category: item.category,
      gender: item.gender,
      occasions: item.occasions,
      description: item.description,
      fabric: item.fabric,
      colorHex: item.colorHex,
      secondaryColorHex: item.secondaryColorHex,
      styleVariant: item.styleVariant,
      imageUrl: item.imageUrl,
      sizeChartJson: sizeChart as unknown as Prisma.InputJsonValue,
      colorTemperature,
    };
  });

  // Insert new items on fresh DBs without duplicating existing IDs
  await prisma.clothingItem.createMany({
    data: enrichedItems,
    skipDuplicates: true,
  });

  // Ensure existing ClothingItem rows receive realistic sizeChartJson & colorTemperature
  const chunkSize = 20;
  for (let i = 0; i < enrichedItems.length; i += chunkSize) {
    const chunk = enrichedItems.slice(i, i + chunkSize);
    await Promise.all(
      chunk.map((item) =>
        prisma.clothingItem.update({
          where: { id: item.id },
          data: {
            sizeChartJson: item.sizeChartJson,
            colorTemperature: item.colorTemperature,
          },
        })
      )
    );
  }

  const allOffers = SEED_ITEMS.flatMap((item) =>
    item.offers.map((offer) => ({
      id: offer.id,
      clothingItemId: offer.clothingItemId,
      platform: offer.platform,
      priceInr: offer.priceInr,
      mrpInr: offer.mrpInr,
      availableSizes: offer.availableSizes,
      productUrl: offer.productUrl || null,
      affiliateUrl: offer.affiliateUrl,
      inStock: offer.inStock,
      deliveryEstimate: offer.deliveryEstimate,
    }))
  );

  await prisma.productOffer.createMany({
    data: allOffers,
    skipDuplicates: true,
  });

  // Ensure existing offers stay synchronized with XXL sizes, productUrl, and affiliateUrl
  for (let i = 0; i < allOffers.length; i += chunkSize) {
    const chunk = allOffers.slice(i, i + chunkSize);
    await Promise.all(
      chunk.map((offer) =>
        prisma.productOffer.update({
          where: { id: offer.id },
          data: {
            availableSizes: offer.availableSizes,
            productUrl: offer.productUrl,
            affiliateUrl: offer.affiliateUrl,
          },
        })
      )
    );
  }

  // Seed 8 diverse pre-defined Indian PRESET FashionModel records (4 Male, 4 Female)
  for (const preset of PRESET_MODELS) {
    const anatomy = computeAnatomyProfile(preset);
    const data = {
      userId: null,
      name: preset.name,
      sourceType: ModelSourceType.PRESET,
      category: preset.category,
      isDefault: preset.isDefault,
      isPrivate: false,
      ethnicity: preset.ethnicity,
      ageBracket: preset.ageBracket,
      skinTone: preset.skinTone,
      undertone: preset.undertone,
      hairColor: preset.hairColor,
      hairStyle: preset.hairStyle,
      facialHair: preset.facialHair,
      glasses: preset.glasses,
      extraNotes: preset.extraNotes.slice(0, 200),
      heightCm: preset.heightCm,
      weightKg: preset.weightKg,
      chestCm: preset.chestCm,
      waistCm: preset.waistCm,
      hipsCm: preset.hipsCm,
      shoulderCm: preset.shoulderCm,
      computedBuild: anatomy.computedBuild,
      computedBodyShape: anatomy.computedBodyShape,
      promptSummary: anatomy.promptSummary,
      baseImageUrl: preset.baseImageUrl,
      turnaroundImageUrl: preset.turnaroundImageUrl,
      storagePath: null,
    };

    await prisma.fashionModel.upsert({
      where: { id: preset.id },
      update: data,
      create: {
        id: preset.id,
        ...data,
      },
    });
  }

  // Preserve default demo user, starter studio quota, and legacy profiles cleanly
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@erafit.in' },
    update: { onboardingCompleted: true },
    create: {
      id: 'user-demo',
      email: 'demo@erafit.in',
      name: 'Aarav Sharma',
      gender: 'Male',
      authProvider: 'google_mock',
      onboardingCompleted: true,
    },
  });

  await prisma.userStudioQuota.upsert({
    where: { userId: demoUser.id },
    update: {},
    create: {
      userId: demoUser.id,
      customModelsUsed: 0,
      customModelsLimit: 2,
      tryOnsUsed: 0,
      tryOnsLimit: 10,
    },
  });

  const existingProfiles = await prisma.mannequinProfile.count({
    where: { userId: demoUser.id },
  });

  if (existingProfiles === 0) {
    await prisma.mannequinProfile.createMany({
      data: [
        {
          id: 'profile-demo-1',
          userId: demoUser.id,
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
          userId: demoUser.id,
          profileName: 'Festive & Ethnic Layering',
          heightCm: 176,
          chestCm: 102,
          waistCm: 85,
          hipsCm: 98,
          shouldersCm: 47.5,
          isDefault: false,
        },
      ],
      skipDuplicates: true,
    });
  }

  console.log(
    `Seeded ${SEED_ERAS.length} eras, ${enrichedItems.length} clothing items (with size charts & color temps), ${allOffers.length} INR offers, and ${PRESET_MODELS.length} Indian preset AI fashion models.`
  );
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
