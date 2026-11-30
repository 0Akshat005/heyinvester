import * as dotenv from 'dotenv';
import { eq } from 'drizzle-orm';
import * as schema from './schema';
import { PROJECTS } from '../lib/projects-data';

dotenv.config({ path: '.env' });

const runSeed = async () => {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not defined');
  }

  const { db } = await import('./index');

  console.log('Seeding projects...');

  for (let idx = 0; idx < PROJECTS.length; idx++) {
    const p = PROJECTS[idx];
    const existing = await db
      .select({ id: schema.projects.id })
      .from(schema.projects)
      .where(eq(schema.projects.slug, p.slug));

    if (existing.length > 0) {
      console.log(`Already exists: ${p.name}`);
      continue;
    }

    const mappedType =
      p.type === 'residential'
        ? 'residential'
        : p.type === 'commercial'
        ? 'commercial'
        : 'residential_commercial';

    const mappedStatus =
      p.status === 'coming-soon'
        ? 'coming_soon'
        : p.status === 'sold'
        ? 'sold_out'
        : 'available';

    const priceDisplay = p.pricePerSqft
      ? `₹${p.pricePerSqft.toLocaleString('en-IN')}`
      : 'Sold Out';

    const nmrdaApproved = p.approvals.some((a) => a.toUpperCase().includes('NMRDA'));
    const rlApproved = p.approvals.some((a) => a.toUpperCase().includes('RL'));
    const loanPercentage =
      p.loanEligible === true
        ? '80%'
        : typeof p.loanEligible === 'string'
        ? p.loanEligible
        : null;

    const [insertedProject] = await db
      .insert(schema.projects)
      .values({
        name: p.name,
        slug: p.slug,
        shortDescription: p.description,
        description: p.longDescription || p.description,
        location: p.location,
        corridor: p.area,
        projectType: mappedType,
        status: mappedStatus,
        pricePerSqft: priceDisplay,
        startingPrice: p.startingPriceDisplay || null,
        reraNumber: p.rera || null,
        loanPercentage,
        nmrdaApproved,
        rlApproved,
        titleClear: true,
        published: true,
        isFeatured: Boolean(p.featured),
        displayOrder: idx + 1,
        coverImageUrl: p.image,
        latitude: p.coordinates ? String(p.coordinates.lat) : null,
        longitude: p.coordinates ? String(p.coordinates.lng) : null,
      })
      .returning();

    if (p.plotSizes.length > 0) {
      await db.insert(schema.projectPlotSizes).values(
        p.plotSizes.map((size, i) => ({
          projectId: insertedProject.id,
          sizeSqFt: String(size),
          sortOrder: i,
        }))
      );
    }

    if (p.features.length > 0) {
      await db.insert(schema.projectAmenities).values(
        p.features.map((name, i) => ({
          projectId: insertedProject.id,
          name,
          sortOrder: i,
        }))
      );
    }

    if (p.additionalDetails?.length) {
      await db.insert(schema.projectLocationAdvantages).values(
        p.additionalDetails.map((adv, i) => ({
          projectId: insertedProject.id,
          landmark: adv.label,
          distance: adv.value,
          sortOrder: i,
        }))
      );
    }

    if (p.gallery?.length) {
      await db.insert(schema.projectImages).values(
        p.gallery.map((imageUrl, i) => ({
          projectId: insertedProject.id,
          imageUrl,
          cloudinaryPublicId: `local_gallery_${p.slug}_${i}`,
          imageType: 'gallery' as const,
          sortOrder: i,
        }))
      );
    }

    console.log(`Seeded: ${p.name}`);
  }

  const existingSettings = await db
    .select({ id: schema.siteSettings.id })
    .from(schema.siteSettings)
    .where(eq(schema.siteSettings.id, 'global'));

  if (existingSettings.length === 0) {
    await db.insert(schema.siteSettings).values({
      id: 'global',
      phone: '+91 93256 50256',
      whatsapp: '+91 93256 50256',
      email: 'info@heyinvestor.in',
      address: '103 Ghatate Building,\nWHC Road,\nNr. Law College Sq.,\nNagpur',
      mahaReraNumber: 'A50500037507',
      heroSliderInterval: 2500,
    });
    console.log('Seeded global settings');
  }

  console.log('Seeding complete');
  process.exit(0);
};

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
