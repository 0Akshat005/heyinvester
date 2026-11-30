import { Metadata } from 'next';
import { Suspense } from 'react';
import ProjectsClient from './ProjectsClient';
import { getPublishedProjectsForListing } from '@/lib/public-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Curated Plotted Developments | Hey Investor Nagpur',
  description:
    'Explore verified residential and commercial plots for sale across Nagpur’s top infrastructure corridors: Wardha Road, Hingna, Amravati Road, and Koradi Road. NMRDA and RL sanctioned.',
};

export default async function ProjectsPage() {
  const formattedProjects = await getPublishedProjectsForListing();

  return (
    <Suspense fallback={<div className="pt-40 text-center text-[#141414]/65">Loading projects...</div>}>
      <ProjectsClient projects={formattedProjects as any} />
    </Suspense>
  );
}
