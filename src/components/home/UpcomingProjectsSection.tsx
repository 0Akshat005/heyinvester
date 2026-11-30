import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, MapPin, ShieldCheck, CheckCircle2, Clock } from 'lucide-react';
import FadeIn from '@/components/ui/FadeIn';
import { createWhatsAppUrl } from '@/lib/whatsapp';
import {
  formatPlotSizesSummary,
  formatPricePerSqft,
  formatProjectTypeLabel,
  getStatusBadgeClasses,
  getStatusLabel,
} from '@/lib/project-utils';

export interface UpcomingProjectCardData {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  location: string;
  projectType: string;
  status: string;
  pricePerSqft: string;
  startingPrice?: string | null;
  reraNumber?: string | null;
  loanPercentage?: string | null;
  nmrdaApproved?: boolean | null;
  rlApproved?: boolean | null;
  coverImageUrl?: string | null;
  plotSizes?: { sizeSqFt: string; label?: string | null }[];
  amenities?: { name: string }[];
}

interface UpcomingProjectsSectionProps {
  projects: UpcomingProjectCardData[];
  whatsappNumber?: string;
}

export default function UpcomingProjectsSection({
  projects,
  whatsappNumber = '',
}: UpcomingProjectsSectionProps) {
  if (!projects || projects.length === 0) {
    return null;
  }

  const isSingle = projects.length === 1;

  return (
    <section
      id="upcoming-projects"
      className="w-full bg-[#FAF9F6] pt-10 pb-12 lg:pt-14 lg:pb-16 overflow-hidden border-t border-[#E7E3DA]/70"
    >
      <div className="max-w-[1360px] mx-auto px-6">
        {/* Section Header */}
        <FadeIn direction="up">
          <div className="flex flex-col items-center text-center max-w-3xl mx-auto mb-10">
            <div className="flex items-center justify-center mb-3">
              <span className="text-[#139D46] text-[11px] md:text-[12px] font-bold font-sans uppercase tracking-[0.16em]">
                UPCOMING DEVELOPMENTS
              </span>
            </div>
            <h2 className="font-display text-[36px] md:text-[44px] lg:text-[52px] leading-[1.1] tracking-tight mb-4">
              <span className="text-[#111714] font-medium">Upcoming </span>
              <span className="text-[#139D46] font-medium">Projects</span>
            </h2>
            <p className="font-sans text-[15px] lg:text-[16px] text-[#56605A] leading-relaxed">
              Early-access plotted layouts and upcoming launches in Nagpur’s emerging residential corridors.
            </p>
          </div>
        </FadeIn>

        {/* Responsive Cards Grid */}
        <div
          className={
            isSingle
              ? 'max-w-[980px] mx-auto grid grid-cols-1 gap-6'
              : 'max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8'
          }
        >
          {projects.map((project, idx) => {
            const statusLabel = getStatusLabel(project.status);
            const statusClasses = getStatusBadgeClasses(project.status);
            const plotSizeText = project.plotSizes?.length
              ? project.plotSizes.length > 4
                ? formatPlotSizesSummary(
                    project.plotSizes.map((s) => s.sizeSqFt),
                    { withUnit: true, includeCount: true }
                  )
                : project.plotSizes
                    .map((s) => s.label || `${s.sizeSqFt} sq.ft.`)
                    .join(' / ')
              : 'Layout Plot Configurations';

            const tags: string[] = [formatProjectTypeLabel(project.projectType)];
            if (project.nmrdaApproved) tags.push('NMRDA Approved');
            if (project.rlApproved) tags.push('RL Approved');
            if (project.loanPercentage) {
              tags.push(
                /^\d+(\.\d+)?%?$/.test(project.loanPercentage.trim())
                  ? `${project.loanPercentage.replace(/%/g, '').trim()}% Bank Finance`
                  : project.loanPercentage
              );
            }

            const highlightFeatures = (project.amenities || []).slice(0, 4);

            return (
              <FadeIn key={project.id} direction="up" delay={idx * 0.08}>
                <article
                  className={`bg-white border border-[#E7E3DA] rounded-[12px] overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)] transition-all duration-300 group h-full flex flex-col ${
                    isSingle ? 'md:grid md:grid-cols-12' : ''
                  }`}
                >
                  {/* Media / Visual Frame */}
                  <Link
                    href={`/projects/${project.slug}`}
                    className={`relative block overflow-hidden bg-[#111714] border-b border-[#E7E3DA] ${
                      isSingle
                        ? 'md:col-span-5 md:border-b-0 md:border-r min-h-[240px] md:min-h-full'
                        : 'aspect-[16/9] w-full'
                    }`}
                  >
                    {project.coverImageUrl ? (
                      <Image
                        src={project.coverImageUrl}
                        alt={project.name}
                        fill
                        quality={90}
                        sizes={
                          isSingle
                            ? '(max-width: 768px) 100vw, 42vw'
                            : '(max-width: 1024px) 100vw, 50vw'
                        }
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full min-h-[220px] bg-gradient-to-br from-[#111714] via-[#152B1F] to-[#176B4D] p-6 sm:p-8 flex flex-col justify-between text-[#FAF9F6] relative">
                        <div
                          className="absolute inset-0 opacity-10 pointer-events-none"
                          style={{
                            backgroundImage:
                              'linear-gradient(to right, rgba(250,249,246,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(250,249,246,0.2) 1px, transparent 1px)',
                            backgroundSize: '36px 36px',
                          }}
                        />
                        <div className="relative z-10 flex justify-end">
                          <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#E5F0EB]/80">
                            Nagpur Layout
                          </span>
                        </div>
                        <div className="relative z-10 space-y-1.5 pt-8">
                          <span className="text-[10px] font-sans font-bold uppercase tracking-[0.18em] text-[#E5F0EB]/80 block">
                            {formatProjectTypeLabel(project.projectType)}
                          </span>
                          <p className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-white">
                            {project.name}
                          </p>
                          <p className="text-xs sm:text-sm text-[#FAF9F6]/80 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#139D46] shrink-0" />
                            <span>{project.location}</span>
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Top-Left Status Badge (Never hardcoded AVAILABLE) */}
                    <div className="absolute top-3.5 left-3.5 z-10">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-[10px] font-bold uppercase tracking-wider shadow-sm ${statusClasses}`}
                      >
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{statusLabel}</span>
                      </span>
                    </div>

                    {/* Optional RERA Badge */}
                    {project.reraNumber && (
                      <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-1.5 px-2.5 py-1 bg-white/95 backdrop-blur-xs text-[#111714] rounded-lg text-[10px] font-bold border border-[#111714] shadow-sm">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#111714] shrink-0" strokeWidth={2.5} />
                        <span className="font-mono font-extrabold">{project.reraNumber}</span>
                      </div>
                    )}
                  </Link>

                  {/* Content Body */}
                  <div
                    className={`p-5 sm:p-6 flex flex-col flex-grow space-y-4 ${
                      isSingle ? 'md:col-span-7 justify-between' : ''
                    }`}
                  >
                    <div className="space-y-3">
                      {/* Tags Row */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {tags.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1 bg-[#F4F9F6] text-[#176B4D] text-[10px] sm:text-[11px] font-semibold px-2.5 py-1 rounded-[6px] border border-[#139D46]/15"
                          >
                            <ShieldCheck className="w-3 h-3 shrink-0 text-[#139D46]" />
                            <span>{tag}</span>
                          </span>
                        ))}
                      </div>

                      {/* Title & Location */}
                      <div>
                        <h3 className="font-display text-[22px] sm:text-[26px] text-[#111714] leading-tight mb-1.5 group-hover:text-[#139D46] transition-colors">
                          <Link href={`/projects/${project.slug}`}>{project.name}</Link>
                        </h3>
                        <div className="flex items-center gap-1.5 text-[#56605A] text-[12px] sm:text-[13px] font-medium">
                          <MapPin className="w-3.5 h-3.5 text-[#139D46] shrink-0" />
                          <span>{project.location}</span>
                        </div>
                      </div>

                      {/* Prominent Special Rate & Plot Sizes Box */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 sm:p-4 bg-[#FAF9F6] rounded-[10px] border border-[#E7E3DA]">
                        <div>
                          <span className="text-[10px] text-[#176B4D] font-bold uppercase tracking-[0.14em] block mb-0.5">
                            Special Rate
                          </span>
                          <span className="font-display text-[20px] sm:text-[22px] font-semibold text-[#111714] leading-snug block">
                            {formatPricePerSqft(project.pricePerSqft, { withUnit: true })}
                          </span>
                        </div>
                        <div className="sm:border-l sm:border-[#E7E3DA] sm:pl-4">
                          <span className="text-[10px] text-[#56605A] font-bold uppercase tracking-[0.14em] block mb-0.5">
                            Plot Area Range
                          </span>
                          <span className="font-sans text-[13px] sm:text-[14px] font-semibold text-[#111714] leading-snug block">
                            {plotSizeText}
                          </span>
                        </div>
                      </div>

                      {/* Summary */}
                      <p className="font-sans text-[13px] sm:text-[14px] text-[#56605A] leading-relaxed">
                        {project.shortDescription}
                      </p>

                      {/* Key Features Preview */}
                      {highlightFeatures.length > 0 && (
                        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-1">
                          {highlightFeatures.map((feat) => (
                            <div
                              key={feat.name}
                              className="flex items-center gap-1.5 text-[11px] sm:text-[12px] text-[#111714]"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#139D46] shrink-0" />
                              <span className="truncate">{feat.name}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Accessible CTA Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-4 border-t border-[#E7E3DA] mt-auto">
                      <Link
                        href={`/projects/${project.slug}`}
                        className="min-h-[44px] px-4 flex items-center justify-center text-[#111714] border border-[#E7E3DA] rounded-[8px] font-sans font-semibold text-[13px] hover:bg-[#FAF9F6] hover:border-[#111714] transition-colors"
                      >
                        View Project Details
                      </Link>
                      <a
                        href={createWhatsAppUrl(
                          whatsappNumber,
                          `Hi Hey Investor, I’m interested in the upcoming project ${project.name} (${project.location}). Please share layout details and site visit information.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-4 flex items-center justify-center gap-1.5 text-white bg-[#139D46] rounded-[8px] font-sans font-semibold text-[13px] hover:bg-[#0A3D2A] transition-colors shadow-sm"
                      >
                        <span>Enquire Now</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </article>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}
