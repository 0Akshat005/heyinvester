import { Metadata } from 'next';
import { Suspense } from 'react';
import ProjectsClient from './ProjectsClient';
import { db } from '@/db';
import { projects as projectsTable, projectPlotSizes } from '@/db/schema';
import { eq, asc, and, ne } from 'drizzle-orm';
import { normalizeProjectStatus } from '@/lib/project-utils';

export const metadata: Metadata = {
  title: 'Curated Plotted Developments | Hey Investor Nagpur',
  description:
    'Explore verified residential and commercial plots for sale across Nagpur’s top infrastructure corridors: Wardha Road, Hingna, Amravati Road, Dhabha, and Koradi Road.',
};

export default async function ProjectsPage() {
  const dbProjects = await db.query.projects.findMany({
      where: and(eq(projectsTable.published, true), ne(projectsTable.status, 'inactive')),
      orderBy: [asc(projectsTable.displayOrder)],
      with: {
          plotSizes: {
              orderBy: [asc(projectPlotSizes.sortOrder)],
          },
      }
  });

  const formattedProjects = dbProjects.map(p => {
      const approvals = [];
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
          plotSizes: p.plotSizes?.map(s => s.sizeSqFt) || [],
          approvals: approvals,
          rera: p.reraNumber,
      };
  });

  return (
    <Suspense fallback={<div className="pt-40 text-center text-[#141414]/65">Loading projects...</div>}>
      <ProjectsClient projects={formattedProjects as any} />
    </Suspense>
  );
}
