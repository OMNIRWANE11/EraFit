import '../src/config/env';
import { PrismaClient } from '@prisma/client';
import { SEED_ERAS, SEED_ITEMS } from '../src/data/seedData';

const prisma = new PrismaClient();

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

  // Batch-insert clothing items mapped to the persisted Era IDs
  await prisma.clothingItem.createMany({
    data: SEED_ITEMS.map((item) => ({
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
    })),
    skipDuplicates: true,
  });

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

  // Ensure existing offers have updated XXL sizes, base productUrl, and affiliateUrl
  const chunkSize = 20;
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

  // Seed default demo user with 2 starter mannequin profiles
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
    `Seeded ${SEED_ERAS.length} eras, ${SEED_ITEMS.length} clothing items, and ${allOffers.length} INR offers.`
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
