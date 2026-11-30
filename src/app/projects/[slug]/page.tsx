import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { db } from '@/db';
import {
  projects as projectsTable,
  projectPlotSizes,
  projectImages,
  projectAmenities,
  projectLocationAdvantages,
  projectDocuments,
} from '@/db/schema';
import { eq, and, ne, asc } from 'drizzle-orm';
import ProjectDetailClient from './ProjectDetailClient';
import {
  formatLoanEligibility,
  normalizeProjectStatus,
  parsePlotAreaRows,
} from '@/lib/project-utils';

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const projects = await db.query.projects.findMany({
      where: and(eq(projectsTable.published, true), ne(projectsTable.status, 'inactive')),
      columns: { slug: true }
  });
  return projects.map((project) => ({
    slug: project.slug,
  }));
}

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await db.query.projects.findFirst({
      where: and(
        eq(projectsTable.slug, slug),
        eq(projectsTable.published, true),
        ne(projectsTable.status, 'inactive')
      )
  });

  if (!project) {
    return {
      title: 'Project Not Found | Hey Investor',
    };
  }

  return {
    title: `${project.name} — Plots in ${project.location} | Hey Investor`,
    description: project.shortDescription || `${project.name} in ${project.location}.`,
    openGraph: {
      title: `${project.name} | Hey Investor Nagpur`,
      description: project.description,
      images: project.coverImageUrl
        ? [
            {
              url: project.coverImageUrl,
              width: 1200,
              height: 630,
              alt: project.name,
            },
          ]
        : undefined,
    },
  };
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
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
      }
  });

  if (!project) {
    notFound();
  }

  const approvals = [];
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

  const formattedProject = {
      ...project,
      status: normalizeProjectStatus(project.status),
      image: project.coverImageUrl || '',
      layoutImageUrl,
      locationImageUrl,
      area: project.corridor || project.location,
      approvals,
      rera: project.reraNumber || undefined,
      plotSizes: project.plotSizes?.map(s => s.sizeSqFt) || [],
      plotAreaRows,
      loanEligible: formatLoanEligibility(project.loanPercentage),
      type: project.projectType,
      description: leadDescription,
      longDescription: extendedDescription,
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
      features: project.amenities?.map(a => a.name) || [],
      additionalDetails: project.locationAdvantages?.map(adv => ({
        label: adv.landmark,
        value: adv.distance,
        category: adv.travelTime || undefined,
      })) || []
  };

  return <ProjectDetailClient project={formattedProject as any} />;
}
