import { PrismaClient } from '@prisma/client';
import { SEED_ERAS, SEED_ITEMS } from '../src/data/seedData';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding EraFit database...');

  for (const era of SEED_ERAS) {
    await prisma.era.upsert({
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
  }

  for (const item of SEED_ITEMS) {
    await prisma.clothingItem.upsert({
      where: { id: item.id },
      update: {
        eraId: item.eraId,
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
      },
      create: {
        id: item.id,
        eraId: item.eraId,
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
      },
    });

    for (const offer of item.offers) {
      await prisma.productOffer.upsert({
        where: { id: offer.id },
        update: {
          clothingItemId: offer.clothingItemId,
          platform: offer.platform,
          priceInr: offer.priceInr,
          mrpInr: offer.mrpInr,
          availableSizes: offer.availableSizes,
          affiliateUrl: offer.affiliateUrl,
          inStock: offer.inStock,
          deliveryEstimate: offer.deliveryEstimate,
        },
        create: offer,
      });
    }
  }

  // Seed default demo user with 2 starter mannequin profiles
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@erafit.in' },
    update: {},
    create: {
      id: 'user-demo',
      email: 'demo@erafit.in',
      name: 'Aarav Sharma',
      gender: 'Male',
      authProvider: 'google_mock',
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
    });
  }

  console.log(`Seeded ${SEED_ERAS.length} eras and ${SEED_ITEMS.length} clothing items.`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
