import { db, isDatabaseConfigured } from '@/db';
import { heroSlides, projects as projectsTable } from '@/db/schema';
import { PROJECTS } from '@/lib/projects-data';
import type { Project } from '@/types';
import { and, asc, eq, or } from 'drizzle-orm';

export interface ComingSoonBannerProject {
  name: string;
  status: string;
  coverImageUrl: string | null;
}

export interface PublicListingProject {
  slug: string;
  name: string;
  image: string;
  area: string;
  location: string;
  status: string;
  type: string;
  pricePerSqft: string | number | null;
  description: string;
  plotSizes: (string | number)[];
  approvals: string[];
  rera?: string | null;
}

export interface PublicProjectDetail
  extends Omit<Project, 'pricePerSqft' | 'plotSizes' | 'type' | 'status'> {
  pricePerSqft: string | number | null;
  plotSizes: (string | number)[];
  type: string;
  status: string;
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

export async function getComingSoonProject(): Promise<ComingSoonBannerProject | null> {
  return runDbQuery<ComingSoonBannerProject | null>(
    async () => {
      const project = await db.query.projects.findFirst({
        where: and(
          eq(projectsTable.published, true),
          or(eq(projectsTable.status, 'coming_soon'), eq(projectsTable.status, 'pre_launch'))
        ),
        orderBy: [asc(projectsTable.displayOrder)],
      });
      if (!project) return null;
      return {
        name: project.name,
        status: project.status,
        coverImageUrl: project.coverImageUrl,
      };
    },
    () => {
      const upcoming = PROJECTS.find((p) => p.status === 'coming-soon');
      if (!upcoming) return null;
      return {
        name: upcoming.name,
        status: 'coming_soon',
        coverImageUrl: upcoming.image,
      };
    },
    'getComingSoonProject'
  );
}

export async function getFeaturedPropertyCards() {
  return runDbQuery(
    async () => {
      const dbProjects = await db.query.projects.findMany({
        where: and(eq(projectsTable.published, true), eq(projectsTable.isFeatured, true)),
        orderBy: [asc(projectsTable.displayOrder)],
        with: { plotSizes: true },
      });

      return dbProjects.map((p) => {
        const sizes = p.plotSizes?.map((s) => s.sizeSqFt).join(' / ') + ' sq.ft';
        const tags: string[] = [];
        if (p.projectType === 'residential_commercial') tags.push('Commercial + Residential');
        else if (p.projectType === 'commercial') tags.push('Commercial');

        if (p.nmrdaApproved) tags.push('NMRDA Approved');
        if (p.rlApproved) tags.push('RL Approved');

        return {
          id: p.slug,
          image: p.coverImageUrl || '/placeholder.jpg',
          title: p.name,
          location: p.location,
          pricePerSqft: p.pricePerSqft,
          priceFrom: p.startingPrice || '',
          sizes: sizes || '',
          rera: p.reraNumber || '',
          tags,
        };
      });
    },
    () =>
      PROJECTS.filter((p) => p.featured).map((p) => ({
        id: p.slug,
        image: p.image,
        title: p.name,
        location: p.location,
        pricePerSqft: p.pricePerSqft ? `₹${p.pricePerSqft.toLocaleString('en-IN')}` : 'Sold Out',
        priceFrom: p.startingPriceDisplay || '',
        sizes: p.plotSizes.length ? `${p.plotSizes.join(' / ')} sq.ft` : '',
        rera: p.rera || '',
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

function parseNumericPrice(raw: string | number | null | undefined): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (!raw) return null;
  const cleaned = raw.replace(/[^\d.]/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : null;
}

export async function getPublishedProjectsForListing(): Promise<PublicListingProject[]> {
  return runDbQuery<PublicListingProject[]>(
    async () => {
      const dbProjects = await db.query.projects.findMany({
        where: eq(projectsTable.published, true),
        orderBy: [asc(projectsTable.displayOrder)],
        with: { plotSizes: true },
      });

      return dbProjects.map((p) => {
        const approvals: string[] = [];
        if (p.nmrdaApproved) approvals.push('NMRDA');
        if (p.rlApproved) approvals.push('RL');

        return {
          slug: p.slug,
          name: p.name,
          image: p.coverImageUrl || '/placeholder.jpg',
          area: p.corridor || p.location,
          location: p.location,
          status:
            p.status === 'coming_soon' || p.status === 'pre_launch'
              ? 'coming-soon'
              : p.status === 'sold_out'
              ? 'sold'
              : 'available',
          type: p.projectType === 'residential' ? 'residential' : 'mixed',
          pricePerSqft: parseNumericPrice(p.pricePerSqft),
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
        where: and(eq(projectsTable.slug, slug), eq(projectsTable.published, true)),
        with: {
          plotSizes: true,
          images: true,
          amenities: true,
          locationAdvantages: true,
          documents: true,
        },
      });

      if (!project) return null;

      const approvals: string[] = [];
      if (project.nmrdaApproved) approvals.push('NMRDA');
      if (project.rlApproved) approvals.push('RL');
      if (project.titleClear) approvals.push('Title Clear');

      return {
        slug: project.slug,
        name: project.name,
        location: project.location,
        area: project.location,
        pricePerSqft: parseNumericPrice(project.pricePerSqft),
        startingPriceDisplay: project.startingPrice || undefined,
        rera: project.reraNumber || undefined,
        description: project.description,
        shortDescription: project.shortDescription,
        image: project.coverImageUrl || '/placeholder.jpg',
        approvals,
        plotSizes: project.plotSizes?.map((s) => s.sizeSqFt) || [],
        loanEligible: project.loanPercentage
          ? (() => {
              const num = project.loanPercentage
                .replace(/(%?\s*loan\s*available)+/gi, '')
                .replace(/%/g, '')
                .trim();
              return num ? `${num}% Loan Available` : 'Bank Loan Available';
            })()
          : false,
        type: project.projectType,
        status: project.status,
        longDescription: project.description,
        gallery: (project.images || []).map((i) => i.imageUrl).filter(Boolean),
        features: project.amenities?.map((a) => a.name) || [],
        additionalDetails:
          project.locationAdvantages?.map((adv) => ({
            label: adv.landmark,
            value: adv.distance,
          })) || [],
      };
    },
    () => PROJECTS.find((p) => p.slug === slug) ?? null,
    'getPublishedProjectBySlug'
  );
}

export async function getPublishedProjectSlugs() {
  return runDbQuery(
    async () => {
      const rows = await db.query.projects.findMany({
        where: eq(projectsTable.published, true),
        columns: { slug: true, updatedAt: true },
      });
      return rows;
    },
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
