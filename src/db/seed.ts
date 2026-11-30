import * as dotenv from 'dotenv';
import { eq, or, ilike, and, asc, type SQL } from 'drizzle-orm';
import * as schema from './schema';
import { PROJECTS } from '../lib/projects-data';
import type { ProjectMutationInput } from '@/lib/project-mutations';

dotenv.config({ path: '.env' });

async function upsertSpecialProject(
  db: (typeof import('./index'))['db'],
  whereClause: SQL | undefined,
  payload: ProjectMutationInput,
  options: { preserveCover?: boolean } = {}
) {
  const { createProjectRecord, updateProjectRecord } = await import('@/lib/project-mutations');
  const { deleteFromCloudinary } = await import('@/lib/cloudinary');

  const existing = whereClause
    ? await db.select().from(schema.projects).where(whereClause).limit(1)
    : [];

  if (existing.length === 0) {
    await createProjectRecord(payload);
    console.log(`Created project: ${payload.name}`);
    return;
  }

  const current = existing[0];
  const existingGallery = await db
    .select()
    .from(schema.projectImages)
    .where(and(eq(schema.projectImages.projectId, current.id), eq(schema.projectImages.imageType, 'gallery')))
    .orderBy(asc(schema.projectImages.sortOrder));

  if (
    !options.preserveCover &&
    current.coverImagePublicId &&
    current.coverImageUrl !== payload.coverImageUrl
  ) {
    await deleteFromCloudinary(current.coverImagePublicId);
  }
  if (current.layoutImagePublicId && current.layoutImageUrl !== payload.layoutImageUrl) {
    await deleteFromCloudinary(current.layoutImagePublicId);
  }

  await updateProjectRecord(current.id, {
    ...payload,
    slug: current.slug || payload.slug,
    ...(options.preserveCover
      ? {
          coverImageUrl: current.coverImageUrl,
          coverImagePublicId: current.coverImagePublicId,
        }
      : {}),
    galleryImages: existingGallery.map((img) => ({
      id: img.id,
      url: img.imageUrl,
      publicId: img.cloudinaryPublicId,
    })),
  });
  console.log(`Updated existing project: ${payload.name} (id: ${current.id})`);
}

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

  // Upsert Upcoming Project: NIT / RL PLOTS – Dhabha, Nagpur
  const nitRlPlotsPayload: ProjectMutationInput = {
    name: 'NIT / RL PLOTS',
    slug: 'nit-rl-plots-dhabha',
    shortDescription:
      'Residential layout plots at Dhabha, Nagpur (approx. 1,153 to 4,892 sq. ft.) at a special rate of ₹3,500/- per sq. ft. Limited plots available — invest today, build your dream tomorrow.',
    description:
      'NIT / RL Plots at Dhabha, Nagpur, Maharashtra offers residential layout plots ranging from approximately 1,153 sq. ft. to 4,892 sq. ft. at a special rate of ₹3,500/- per sq. ft. Limited plots available — book your plot today. For more details and site visit, contact us. Invest today, build your dream tomorrow.',
    location: 'Dhabha, Nagpur, Maharashtra',
    corridor: 'Dhabha, Nagpur',
    projectType: 'residential',
    status: 'coming_soon',
    pricePerSqft: '₹3,500',
    startingPrice: null,
    reraNumber: null,
    loanPercentage: 'Bank Finance Available',
    nmrdaApproved: false,
    rlApproved: true,
    titleClear: false,
    published: true,
    isFeatured: false,
    displayOrder: 1,
    layoutImageUrl: '/PROPERTY/nit-rl-dhabha-layout.jpg',
    layoutImagePublicId: null,
    plotSizes: [
      {
        sizeSqFt: '1,153 – 4,892',
        label: 'Approximately 1,153 Sq. Ft. to 4,892 Sq. Ft.',
      },
    ],
    amenities: [
      { name: 'Bank Finance Available' },
      { name: '9.00 Mtr. Wide Roads' },
      { name: 'Water Line' },
      { name: 'Electricity with DP & Transformer' },
      { name: 'Storm Water Line' },
      { name: 'Sewer Line' },
      { name: 'Street Lights' },
      { name: 'Footpath' },
      { name: 'Open Space' },
      { name: 'Garden Pathway' },
    ],
    locationAdvantages: [
      { landmark: 'Center Point School', distance: 'Short driving distance', travelTime: 'Study' },
      { landmark: 'Sandipani School', distance: 'Short driving distance', travelTime: 'Study' },
      { landmark: 'Delhi Public School', distance: 'Short driving distance', travelTime: 'Study' },
      { landmark: '8+ Other Schools', distance: 'Within a short driving distance', travelTime: 'Study' },
      { landmark: 'Civil Lines', distance: 'Less than 10 minutes away', travelTime: 'Work' },
      { landmark: 'Wadi', distance: 'Less than 10 minutes away', travelTime: 'Work' },
      { landmark: 'Hingna MIDC', distance: 'Less than 10 minutes away', travelTime: 'Work' },
      { landmark: 'Futala Lake', distance: 'Around 10 minutes away', travelTime: 'Unwind' },
      { landmark: 'Gorewada Park', distance: 'Around 10 minutes away', travelTime: 'Unwind' },
      { landmark: 'Seminary Hills', distance: 'Around 10 minutes away', travelTime: 'Unwind' },
      { landmark: 'Bio-Diversity Park', distance: 'Around 10 minutes away', travelTime: 'Unwind' },
    ],
  };

  await upsertSpecialProject(
    db,
    or(
      eq(schema.projects.slug, nitRlPlotsPayload.slug),
      ilike(schema.projects.location, '%Dhabha%'),
      ilike(schema.projects.name, '%NIT%')
    ),
    nitRlPlotsPayload,
    { preserveCover: true }
  );

  // Upsert Project: DEVAKI NAGARI 2 (Mouza Hingna, Nagpur)
  const devakiNagari2Payload: ProjectMutationInput = {
    name: 'DEVAKI NAGARI 2',
    slug: 'devaki-nagari-2',
    shortDescription:
      'Residential plotted development at KH No. 375, Mouza Hingna, Nagpur comprising 30 plots with 9.00 Mtr. internal roads, 582.291 Sq. M. open space, and MahaRERA registration PP1190002502781.',
    description:
      'DEVAKI NAGARI 2 is a residential plotted development situated at KH No. 375, Mouza Hingna, Taluka Hingna, District Nagpur, Maharashtra – 441110 (Quality Project By M/s Dream Home Realities; Venture With & Project Developed By Royal Rise Realtors). Registered under MahaRERA (Reg. No. PP1190002502781, dated 13 March 2026, valid through 31 December 2028), the layout comprises 30 residential plots with 582.291 Sq. M. open space and 9.00 Mtr. wide internal roads. Bank finance up to 90% is indicated across SBI, UBI, ICICI, HDFC, Axis, IDBI Bank and other lenders, subject to bank eligibility and lender approval.',
    location: 'KH No. 375, Mouza Hingna, Taluka Hingna, District Nagpur, Maharashtra – 441110',
    corridor: 'Hingna',
    projectType: 'residential',
    status: 'available',
    pricePerSqft: 'Price on Request',
    startingPrice: null,
    reraNumber: 'PP1190002502781',
    loanPercentage: 'Up to 90% Bank Finance (Subject to bank eligibility & lender approval)',
    nmrdaApproved: false,
    rlApproved: false,
    titleClear: false,
    published: true,
    isFeatured: true,
    displayOrder: 4,
    coverImageUrl: '/PROPERTY/devaki-nagari-2-cover.jpg',
    coverImagePublicId: null,
    layoutImageUrl: '/PROPERTY/devaki-nagari-2-layout-2d.jpg',
    layoutImagePublicId: null,
    locationImageUrl: '/PROPERTY/devaki-nagari-2-location-map.jpg',
    locationImagePublicId: 'static_devaki_nagari_2_location_map',
    plotSizes: [
      { sizeSqFt: '1374.83', label: 'Plot 1 | 127.726 Sq. Mt.' },
      { sizeSqFt: '1398.92', label: 'Plot 2 | 129.964 Sq. Mt.' },
      { sizeSqFt: '1423.00', label: 'Plot 3 | 132.201 Sq. Mt.' },
      { sizeSqFt: '1447.09', label: 'Plot 4 | 134.439 Sq. Mt.' },
      { sizeSqFt: '1471.17', label: 'Plot 5 | 136.676 Sq. Mt.' },
      { sizeSqFt: '1495.26', label: 'Plot 6 | 138.914 Sq. Mt.' },
      { sizeSqFt: '1519.34', label: 'Plot 7 | 141.151 Sq. Mt.' },
      { sizeSqFt: '1543.43', label: 'Plot 8 | 143.389 Sq. Mt.' },
      { sizeSqFt: '2441.02', label: 'Plot 9 | 226.778 Sq. Mt.' },
      { sizeSqFt: '1155.66', label: 'Plot 10 | 107.364 Sq. Mt.' },
      { sizeSqFt: '1037.08', label: 'Plot 11 | 96.348 Sq. Mt.' },
      { sizeSqFt: '1035.82', label: 'Plot 12 | 96.231 Sq. Mt.' },
      { sizeSqFt: '1034.55', label: 'Plot 13 | 96.113 Sq. Mt.' },
      { sizeSqFt: '1033.27', label: 'Plot 14 | 95.994 Sq. Mt.' },
      { sizeSqFt: '1150.14', label: 'Plot 15 | 106.852 Sq. Mt.' },
      { sizeSqFt: '1325.08', label: 'Plot 16 | 123.104 Sq. Mt.' },
      { sizeSqFt: '1033.25', label: 'Plot 17 | 95.992 Sq. Mt.' },
      { sizeSqFt: '1033.25', label: 'Plot 18 | 95.992 Sq. Mt.' },
      { sizeSqFt: '1033.25', label: 'Plot 19 | 95.992 Sq. Mt.' },
      { sizeSqFt: '1033.25', label: 'Plot 20 | 95.992 Sq. Mt.' },
      { sizeSqFt: '1149.42', label: 'Plot 21 | 106.785 Sq. Mt.' },
      { sizeSqFt: '1328.82', label: 'Plot 22 | 123.451 Sq. Mt.' },
      { sizeSqFt: '1061.17', label: 'Plot 23 | 98.586 Sq. Mt.' },
      { sizeSqFt: '1064.50', label: 'Plot 24 | 98.895 Sq. Mt.' },
      { sizeSqFt: '1067.83', label: 'Plot 25 | 99.205 Sq. Mt.' },
      { sizeSqFt: '1071.15', label: 'Plot 26 | 99.513 Sq. Mt.' },
      { sizeSqFt: '1304.70', label: 'Plot 27 | 121.211 Sq. Mt.' },
      { sizeSqFt: '1387.30', label: 'Plot 28 | 128.884 Sq. Mt.' },
      { sizeSqFt: '2477.26', label: 'Plot 29 | 230.145 Sq. Mt.' },
      { sizeSqFt: '2208.27', label: 'Plot 30 | 205.155 Sq. Mt.' },
    ],
    amenities: [
      { name: 'Cement Road' },
      { name: 'Street Lights' },
      { name: 'Sewage Line' },
      { name: 'Drainage Line' },
      { name: 'Electricity' },
      { name: 'Water Supply' },
      { name: 'Garden' },
      { name: 'Plantation' },
      { name: 'Open Space' },
    ],
    locationAdvantages: [
      { landmark: 'RERA Project Name', distance: 'DEVAKI NAGARI 2', travelTime: 'RERA Details' },
      { landmark: 'Registration Number', distance: 'PP1190002502781', travelTime: 'RERA Details' },
      { landmark: 'Registration Date', distance: '13 March 2026', travelTime: 'RERA Details' },
      { landmark: 'Registration Validity', distance: '31 December 2028', travelTime: 'RERA Details' },
      { landmark: 'Quality Project By', distance: 'M/s Dream Home Realities', travelTime: 'RERA Details' },
      { landmark: 'Venture With & Developed By', distance: 'Royal Rise Realtors', travelTime: 'RERA Details' },
      { landmark: 'Sanctioned Plots (RERA Annexure)', distance: '30 Plots (Net Plot Area: 3728.61 Sq. M.)', travelTime: 'RERA Details' },
      { landmark: 'Total Plots', distance: '30', travelTime: 'Layout Specs' },
      { landmark: 'Open Space', distance: '582.291 Sq. M.', travelTime: 'Layout Specs' },
      { landmark: 'Internal Roads', distance: '9.00 Mtr. Wide', travelTime: 'Layout Specs' },
      { landmark: 'Approach Road', distance: '90 Mtr. Wide (9M marked on 2D Plan)', travelTime: 'Layout Specs' },
      { landmark: 'Development Type', distance: 'Residential Plotted Development', travelTime: 'Layout Specs' },
      {
        landmark: '90% Bank Finance Available',
        distance: 'SBI, UBI, ICICI, HDFC, Axis, IDBI Bank & others (Subject to bank eligibility and lender approval)',
        travelTime: 'Financing',
      },
      { landmark: 'Outer Ring Road', distance: 'Direct corridor access (Brochure Map)', travelTime: 'Location Landmarks' },
      { landmark: 'Hingna Bus Stop & Tahsil Office', distance: 'Hingna locality (Brochure Map)', travelTime: 'Location Landmarks' },
      { landmark: 'YCCE College & D-Mart', distance: 'Hingna Road corridor (Brochure Map)', travelTime: 'Location Landmarks' },
      { landmark: 'Sukali & Khadka Village', distance: 'Adjacent villages (Brochure Map)', travelTime: 'Location Landmarks' },
      { landmark: 'Samruddhi Circle', distance: 'Towards Samruddhi Circle (Brochure Map)', travelTime: 'Location Landmarks' },
    ],
    documents: [
      {
        title: "MahaRERA Registration Certificate (Form 'C' — PP1190002502781)",
        documentType: 'rera_certificate',
        fileUrl: '/documents/devaki-nagari-2-rera-certificate.pdf',
        cloudinaryPublicId: 'static_devaki_nagari_2_rera_certificate',
        verified: true,
      },
      {
        title: 'DEVAKI NAGARI 2 — Official Brochure & 2D Layout Plan',
        documentType: 'brochure',
        fileUrl: '/documents/devaki-nagari-2-brochure.pdf',
        cloudinaryPublicId: 'static_devaki_nagari_2_brochure',
        verified: true,
      },
    ],
  };

  await upsertSpecialProject(
    db,
    or(
      eq(schema.projects.slug, devakiNagari2Payload.slug),
      eq(schema.projects.reraNumber, 'PP1190002502781'),
      ilike(schema.projects.name, '%DEVAKI NAGARI 2%'),
      ilike(schema.projects.name, '%DEVAKI NAGRI 2%')
    ),
    devakiNagari2Payload
  );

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
