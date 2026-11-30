import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { getPublishedProjectBySlug, getPublishedProjectSlugs } from '@/lib/public-data';
import ProjectDetailClient from './ProjectDetailClient';

export const dynamic = 'force-dynamic';

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const projects = await getPublishedProjectSlugs();
  return projects.map((project) => ({
    slug: project.slug,
  }));
}

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublishedProjectBySlug(slug);

  if (!project) {
    return {
      title: 'Project Not Found | Hey Investor',
    };
  }

  const shortDesc =
    'shortDescription' in project && typeof project.shortDescription === 'string'
      ? project.shortDescription
      : undefined;

  return {
    title: `${project.name} — Plots in ${project.location} | Hey Investor`,
    description: shortDesc || `${project.name} in ${project.location}.`,
    openGraph: {
      title: `${project.name} | Hey Investor Nagpur`,
      description: project.description,
      images: project.image
        ? [
            {
              url: project.image,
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
  const project = await getPublishedProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  return <ProjectDetailClient project={project} />;
}
