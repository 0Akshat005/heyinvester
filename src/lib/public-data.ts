import { db, isDatabaseConfigured } from '@/db';
import {
  heroSlides,
  projectAmenities,
  projectDocuments,
  projectImages,
  projectLocationAdvantages,
  projectPlotSizes,
  projects as projectsTable,
} from '@/db/schema';
import type { UpcomingProjectCardData } from '@/components/home/UpcomingProjectsSection';
import { PROJECTS } from '@/lib/projects-data';
import {
  formatLoanEligibility,
  formatPlotSizesSummary,
  formatPricePerSqft,
  normalizeProjectStatus,
  parsePlotAreaRows,
} from '@/lib/project-utils';
import type { Project } from '@/types';
import { and, asc, eq, ne, or } from 'drizzle-orm';

export interface PublicListingProject {
  slug: string;
  name: string;
  image: string;
  area: string;
  location: string;
  status: string;
  type: string;
  projectType: string;
  pricePerSqft: string | number | null;
  description: string;
  plotSizes: (string | number)[];
  approvals: string[];
  rera?: string | null;
}

export interface FeaturedPropertyCard {
  id: string;
  image: string | null;
  title: string;
  location: string;
  pricePerSqft: string;
  priceFrom: string;
  sizes: string;
  rera: string;
  rlApproved: boolean;
  tags: string[];
}

export interface PublicProjectDetail extends Project {
  shortDescription?: string;
}

/**
 * Executes a database read when DATABASE_URL is configured and falls back cleanly
 * without triggering Next.js dev overlay console errors when DB is absent or unreachable.
 */
export async function runDbQuery<T>(
  query: () => Promise<T>,
  fallback: () => T,
  label: string
): Promise<T> {
  if (!isDatabaseConfigured()) {
    return fallback();
  }
  try {
    return await query();
  } catch (err) {
    console.warn(`[db fallback] ${label}:`, err instanceof Error ? err.message : err);
    return fallback();
  }
}

export async function getPublicHeroSlides() {
  return runDbQuery(
    () =>
      db.query.heroSlides.findMany({
        where: eq(heroSlides.active, true),
        orderBy: [asc(heroSlides.sortOrder)],
      }),
    () => [],
    'getPublicHeroSlides'
  );
}

export async function getUpcomingProjects(): Promise<UpcomingProjectCardData[]> {
  return runDbQuery<UpcomingProjectCardData[]>(
    async () =>
      db.query.projects.findMany({
        where: and(
          eq(projectsTable.published, true),
          or(eq(projectsTable.status, 'coming_soon'), eq(projectsTable.status, 'pre_launch'))
        ),
        orderBy: [asc(projectsTable.displayOrder)],
        with: {
          plotSizes: {
            orderBy: [asc(projectPlotSizes.sortOrder)],
          },
          amenities: {
            orderBy: [asc(projectAmenities.sortOrder)],
          },
        },
      }),
    () =>
      PROJECTS.filter((p) => p.status === 'coming-soon').map((p) => ({
        id: p.slug,
        name: p.name,
        slug: p.slug,
        shortDescription: p.description,
        location: p.location,
        projectType: p.type,
        status: 'coming_soon',
        pricePerSqft: formatPricePerSqft(p.pricePerSqft),
        startingPrice: p.startingPriceDisplay || null,
        reraNumber: p.rera || null,
        loanPercentage: typeof p.loanEligible === 'string' ? p.loanEligible : p.loanEligible ? '80%' : null,
        nmrdaApproved: p.approvals.some((a) => a.toUpperCase().includes('NMRDA')),
        rlApproved: p.approvals.some((a) => a.toUpperCase().includes('RL')),
        coverImageUrl: p.image || null,
        layoutImageUrl: p.layoutImageUrl || null,
        plotSizes: p.plotSizes.map((size) => ({ sizeSqFt: String(size) })),
        amenities: p.features.map((name) => ({ name })),
      })),
    'getUpcomingProjects'
  );
}

export async function getFeaturedPropertyCards(): Promise<FeaturedPropertyCard[]> {
  return runDbQuery<FeaturedPropertyCard[]>(
    async () => {
      const dbProjects = await db.query.projects.findMany({
        where: and(
          eq(projectsTable.published, true),
          eq(projectsTable.isFeatured, true),
          eq(projectsTable.status, 'available')
        ),
        orderBy: [asc(projectsTable.displayOrder)],
        with: {
          plotSizes: {
            orderBy: [asc(projectPlotSizes.sortOrder)],
          },
        },
      });

      return dbProjects.map((p) => {
        const sizes = formatPlotSizesSummary(
          p.plotSizes?.map((s) => s.sizeSqFt) || [],
          { withUnit: true, includeCount: true }
        );
        const tags: string[] = [];
        if (p.projectType === 'residential_commercial') tags.push('Commercial + Residential');
        else if (p.projectType === 'commercial') tags.push('Commercial');

        if (p.nmrdaApproved) tags.push('NMRDA Approved');
        if (p.rlApproved) tags.push('RL Approved');

        return {
          id: p.slug,
          image: p.coverImageUrl || null,
          title: p.name,
          location: p.location,
          pricePerSqft: formatPricePerSqft(p.pricePerSqft),
          priceFrom: p.startingPrice || '',
          sizes,
          rera: p.reraNumber || '',
          rlApproved: Boolean(p.rlApproved),
          tags,
        };
      });
    },
    () =>
      PROJECTS.filter((p) => p.featured && p.status === 'available').map((p) => ({
        id: p.slug,
        image: p.image || null,
        title: p.name,
        location: p.location,
        pricePerSqft: formatPricePerSqft(p.pricePerSqft),
        priceFrom: p.startingPriceDisplay || '',
        sizes: formatPlotSizesSummary(p.plotSizes, { withUnit: true, includeCount: true }),
        rera: p.rera || '',
        rlApproved: p.approvals.some((a) => a.toUpperCase().includes('RL')),
        tags: [
          ...(p.type === 'mixed'
            ? ['Commercial + Residential']
            : p.type === 'commercial'
            ? ['Commercial']
            : []),
          ...p.approvals,
        ],
      })),
    'getFeaturedPropertyCards'
  );
}

export async function getPublishedProjectsForListing(): Promise<PublicListingProject[]> {
  return runDbQuery<PublicListingProject[]>(
    async () => {
      const dbProjects = await db.query.projects.findMany({
        where: and(eq(projectsTable.published, true), ne(projectsTable.status, 'inactive')),
        orderBy: [asc(projectsTable.displayOrder)],
        with: {
          plotSizes: {
            orderBy: [asc(projectPlotSizes.sortOrder)],
          },
        },
      });

      return dbProjects.map((p) => {
        const approvals: string[] = [];
        if (p.nmrdaApproved) approvals.push('NMRDA Approved');
        if (p.rlApproved) approvals.push('RL Approved');

        return {
          slug: p.slug,
          name: p.name,
          image: p.coverImageUrl || '',
          area: p.corridor || p.location,
          location: p.location,
          status: normalizeProjectStatus(p.status),
          type: p.projectType === 'residential' ? 'residential' : 'mixed',
          projectType: p.projectType,
          pricePerSqft: p.pricePerSqft,
          description: p.shortDescription || p.description,
          plotSizes: p.plotSizes?.map((s) => s.sizeSqFt) || [],
          approvals,
          rera: p.reraNumber,
        };
      });
    },
    () =>
      PROJECTS.map((p) => ({
        slug: p.slug,
        name: p.name,
        image: p.image,
        area: p.area,
        location: p.location,
        status: p.status,
        type: p.type === 'residential' ? 'residential' : 'mixed',
        projectType: p.type,
        pricePerSqft: p.pricePerSqft,
        description: p.description,
        plotSizes: p.plotSizes,
        approvals: p.approvals,
        rera: p.rera,
      })),
    'getPublishedProjectsForListing'
  );
}

export async function getPublishedProjectBySlug(slug: string): Promise<PublicProjectDetail | null> {
  return runDbQuery<PublicProjectDetail | null>(
    async () => {
      const project = await db.query.projects.findFirst({
        where: and(
          eq(projectsTable.slug, slug),
          eq(projectsTable.published, true),
          ne(projectsTable.status, 'inactive')
        ),
        with: {
          plotSizes: { orderBy: [asc(projectPlotSizes.sortOrder)] },
          images: { orderBy: [asc(projectImages.sortOrder)] },
          amenities: { orderBy: [asc(projectAmenities.sortOrder)] },
          locationAdvantages: { orderBy: [asc(projectLocationAdvantages.sortOrder)] },
          documents: { orderBy: [asc(projectDocuments.sortOrder)] },
        },
      });

      if (!project) return null;

      const approvals: string[] = [];
      if (project.nmrdaApproved) approvals.push('NMRDA Approved');
      if (project.rlApproved) approvals.push('RL Approved');
      if (project.titleClear) approvals.push('Title Clear');

      const leadDescription = project.shortDescription || project.description;
      const extendedDescription =
        project.shortDescription && project.description && project.description !== project.shortDescription
          ? project.description
          : undefined;

      const layoutImageUrl =
        project.layoutImageUrl ||
        project.images?.find((i) => i.imageType === 'masterplan')?.imageUrl ||
        null;

      const locationImageUrl =
        project.images?.find((i) => i.imageType === 'location')?.imageUrl || null;

      const plotAreaRows = parsePlotAreaRows(project.plotSizes);

      return {
        slug: project.slug,
        name: project.name,
        location: project.location,
        area: project.corridor || project.location,
        pricePerSqft: project.pricePerSqft,
        startingPriceDisplay: project.startingPrice || undefined,
        rera: project.reraNumber || undefined,
        description: leadDescription,
        shortDescription: project.shortDescription,
        longDescription: extendedDescription,
        image: project.coverImageUrl || '',
        layoutImageUrl,
        locationImageUrl,
        approvals,
        plotSizes: project.plotSizes?.map((s) => s.sizeSqFt) || [],
        plotAreaRows,
        loanEligible: formatLoanEligibility(project.loanPercentage),
        type: project.projectType as Project['type'],
        status: normalizeProjectStatus(project.status),
        gallery: (project.images || [])
          .filter((i) => i.imageType !== 'masterplan' && i.imageType !== 'location')
          .map((i) => i.imageUrl)
          .filter(Boolean),
        documents: (project.documents || []).map((doc) => ({
          id: doc.id,
          title: doc.title,
          documentType: doc.documentType,
          fileUrl: doc.fileUrl,
          verified: doc.verified,
        })),
        features: project.amenities?.map((a) => a.name) || [],
        additionalDetails:
          project.locationAdvantages?.map((adv) => ({
            label: adv.landmark,
            value: adv.distance,
            category: adv.travelTime || undefined,
          })) || [],
      };
    },
    () => PROJECTS.find((p) => p.slug === slug) ?? null,
    'getPublishedProjectBySlug'
  );
}

export async function getPublishedProjectSlugs() {
  return runDbQuery(
    async () =>
      db.query.projects.findMany({
        where: and(eq(projectsTable.published, true), ne(projectsTable.status, 'inactive')),
        columns: { slug: true, updatedAt: true },
      }),
    () =>
      PROJECTS.map((p) => ({
        slug: p.slug,
        updatedAt: new Date(),
      })),
    'getPublishedProjectSlugs'
  );
}

export async function getProjectsSummaryList() {
  return runDbQuery(
    () =>
      db
        .select({
          id: projectsTable.id,
          slug: projectsTable.slug,
          name: projectsTable.name,
          location: projectsTable.location,
          status: projectsTable.status,
        })
        .from(projectsTable)
        .where(and(eq(projectsTable.published, true), ne(projectsTable.status, 'inactive')))
        .orderBy(asc(projectsTable.displayOrder)),
    () =>
      PROJECTS.map((p) => ({
        id: p.slug,
        slug: p.slug,
        name: p.name,
        location: p.location,
        status:
          p.status === 'coming-soon'
            ? 'coming_soon'
            : p.status === 'sold'
            ? 'sold_out'
            : 'available',
      })),
    'getProjectsSummaryList'
  );
}
