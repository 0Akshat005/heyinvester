import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, MapPin, ShieldCheck, CheckCircle2, Clock } from 'lucide-react';
import FadeIn from '@/components/ui/FadeIn';
import { createWhatsAppUrl } from '@/lib/whatsapp';
import {
  formatLoanEligibility,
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
  layoutImageUrl?: string | null;
  plotSizes?: { sizeSqFt: string; label?: string | null }[];
  amenities?: { name: string }[];
}

interface UpcomingProjectsSectionProps {
  projects: UpcomingProjectCardData[];
  whatsappNumber?: string;
}

function getVerificationBadge(project: UpcomingProjectCardData) {
  if (project.reraNumber) {
    return { label: `RERA: ${project.reraNumber}`, isRera: true };
  }
  if (project.nmrdaApproved && project.rlApproved) {
    return { label: 'NMRDA & RL Sanctioned', isRera: false };
  }
  if (project.nmrdaApproved) {
    return { label: 'NMRDA Sanctioned', isRera: false };
  }
  if (project.rlApproved) {
    return { label: 'RL Sanctioned', isRera: false };
  }
  return null;
}

function getCardHighlights(project: UpcomingProjectCardData): string[] {
  const items: string[] = [];
  const loanLabel = formatLoanEligibility(project.loanPercentage);
  if (loanLabel) {
    items.push(loanLabel);
  }

  for (const amenity of project.amenities || []) {
    const name = amenity.name.trim();
    if (!name) continue;
    const isDuplicateFinance =
      loanLabel && /bank\s*finance|loan/i.test(name) && /bank\s*finance|loan/i.test(loanLabel);
    if (!isDuplicateFinance && !items.includes(name)) {
      items.push(name);
    }
    if (items.length >= 4) break;
  }

  return items.slice(0, 4);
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
      className="w-full bg-[#FAF9F6] pt-10 pb-14 lg:pt-14 lg:pb-16 overflow-hidden border-t border-[#E7E3DA]/70"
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
            const verificationBadge = getVerificationBadge(project);
            const mediaUrl = project.coverImageUrl || project.layoutImageUrl || null;
            const plotSizeText =
              formatPlotSizesSummary(
                project.plotSizes?.map((s) => s.sizeSqFt) || [],
                { withUnit: true, includeCount: true }
              ) || 'Multiple Plot Sizes';
            const highlightFeatures = getCardHighlights(project);

            return (
              <FadeIn key={project.id} direction="up" delay={idx * 0.08}>
                <article
                  className={`bg-white border border-[#E7E3DA] rounded-[12px] overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)] transition-all duration-300 group h-full flex flex-col ${
                    isSingle ? 'md:grid md:grid-cols-12' : ''
                  }`}
                >
                  {/* Gallery Frame — Preserves full layout plans & posters without cropping or overlay clutter */}
                  <Link
                    href={`/projects/${project.slug}`}
                    className={`relative block overflow-hidden bg-[#FAF9F6] border-b border-[#E7E3DA] p-3 sm:p-4 ${
                      isSingle
                        ? 'md:col-span-5 md:border-b-0 md:border-r min-h-[240px] md:min-h-full flex items-center'
                        : 'aspect-[16/10] w-full'
                    }`}
                  >
                    {mediaUrl ? (
                      <div className="relative w-full h-full rounded-[8px] overflow-hidden bg-white border border-[#E7E3DA]/70">
                        <Image
                          src={mediaUrl}
                          alt={
                            project.coverImageUrl
                              ? project.name
                              : `${project.name} layout plan`
                          }
                          fill
                          quality={90}
                          sizes={
                            isSingle
                              ? '(max-width: 768px) 100vw, 42vw'
                              : '(max-width: 1024px) 100vw, 50vw'
                          }
                          className="object-contain p-1 transition-transform duration-700 group-hover:scale-[1.03]"
                        />
                      </div>
                    ) : (
                      <div className="w-full h-full min-h-[200px] rounded-[8px] bg-gradient-to-br from-[#111714] via-[#152B1F] to-[#176B4D] p-6 flex items-end text-[#FAF9F6] relative">
                        <div
                          className="absolute inset-0 opacity-10 pointer-events-none"
                          style={{
                            backgroundImage:
                              'linear-gradient(to right, rgba(250,249,246,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(250,249,246,0.2) 1px, transparent 1px)',
                            backgroundSize: '36px 36px',
                          }}
                        />
                        <span className="relative z-10 text-xs font-mono uppercase tracking-[0.18em] text-[#E5F0EB]/85">
                          Layout Visual Coming Soon
                        </span>
                      </div>
                    )}
                  </Link>

                  {/* Content Body */}
                  <div
                    className={`p-5 sm:p-6 flex flex-col flex-grow ${
                      isSingle ? 'md:col-span-7 justify-between' : ''
                    }`}
                  >
                    <div className="space-y-4">
                      {/* Single-Row Aligned Status & Verification Strip */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] text-[10px] font-bold uppercase tracking-wider ${statusClasses}`}
                        >
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>{statusLabel}</span>
                        </span>

                        {verificationBadge && (
                          <span className="inline-flex items-center gap-1 bg-white text-[#111714] border border-[#111714]/25 px-2.5 py-1 rounded-[5px] text-[10px] sm:text-[11px] font-semibold">
                            <ShieldCheck className="w-3 h-3 text-[#139D46] shrink-0" strokeWidth={2.25} />
                            <span className={verificationBadge.isRera ? 'font-mono font-bold' : ''}>
                              {verificationBadge.label}
                            </span>
                          </span>
                        )}
                      </div>

                      {/* Category Eyebrow, Title & Location */}
                      <div>
                        <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#176B4D] mb-1">
                          {formatProjectTypeLabel(project.projectType)}
                        </span>
                        <h3 className="font-display text-[22px] sm:text-[26px] text-[#111714] leading-tight mb-1.5 group-hover:text-[#139D46] transition-colors">
                          <Link href={`/projects/${project.slug}`}>{project.name}</Link>
                        </h3>
                        <div className="flex items-center gap-1.5 text-[#56605A] text-[12px] sm:text-[13px] font-medium">
                          <MapPin className="w-3.5 h-3.5 text-[#139D46] shrink-0" />
                          <span className="truncate">{project.location}</span>
                        </div>
                      </div>

                      {/* Symmetric Dual-Metric Strip */}
                      <div className="grid grid-cols-2 gap-3 p-3.5 sm:p-4 bg-[#FAF9F6] rounded-[10px] border border-[#E7E3DA]">
                        <div className="pr-2 border-r border-[#E7E3DA]">
                          <span className="text-[10px] text-[#176B4D] font-bold uppercase tracking-[0.14em] block mb-1">
                            Special Rate
                          </span>
                          <span className="font-display text-[19px] sm:text-[22px] font-semibold text-[#111714] leading-snug block tabular-nums">
                            {formatPricePerSqft(project.pricePerSqft, { withUnit: true })}
                          </span>
                        </div>
                        <div className="pl-1 sm:pl-2">
                          <span className="text-[10px] text-[#56605A] font-bold uppercase tracking-[0.14em] block mb-1">
                            Plot Area
                          </span>
                          <span className="font-sans text-[13px] sm:text-[14px] font-semibold text-[#111714] leading-snug block tabular-nums">
                            {plotSizeText}
                          </span>
                        </div>
                      </div>

                      {/* Focused Two-Line Summary */}
                      <p className="font-sans text-[13px] sm:text-[14px] text-[#56605A] leading-relaxed line-clamp-2 min-h-[42px]">
                        {project.shortDescription}
                      </p>

                      {/* 4 Scannable Key Highlights */}
                      {highlightFeatures.length > 0 && (
                        <div className="grid grid-cols-2 gap-x-3 gap-y-2 pt-0.5">
                          {highlightFeatures.map((feat) => (
                            <div
                              key={feat}
                              className="flex items-center gap-1.5 text-[11px] sm:text-[12px] text-[#111714]"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#139D46] shrink-0" />
                              <span className="truncate">{feat}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Baseline-Aligned CTA Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-4 mt-5 border-t border-[#E7E3DA]">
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
