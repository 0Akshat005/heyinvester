'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
} from '@/components/ui/icons';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Camera,
  X,
  GraduationCap,
  Briefcase,
  Trees,
  MapPin,
  Clock,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Map as MapIcon,
  FileText,
  Download,
  ExternalLink,
  Landmark,
  Lightbulb,
  Zap,
  Droplets,
  Droplet,
  Waves,
  Sprout,
  Milestone,
} from 'lucide-react';
import { AdditionalDetail, Project } from '@/types';
import SiteVisitModal from '@/components/forms/SiteVisitModal';
import { useSiteSettings } from '@/components/layout/SiteSettingsProvider';
import {
  formatPlotSizesSummary,
  formatPricePerSqft,
  formatProjectTypeLabel,
  getStatusLabel,
} from '@/lib/project-utils';

const RESERVED_DETAIL_CATEGORIES = new Set([
  'rera details',
  'layout specs',
  'financing',
  'location landmarks',
]);

function getAmenityIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes('cement') || lower.includes('road')) return Milestone;
  if (lower.includes('light')) return Lightbulb;
  if (lower.includes('sew')) return Waves;
  if (lower.includes('drain') || lower.includes('storm')) return Droplets;
  if (lower.includes('electric') || lower.includes('transformer')) return Zap;
  if (lower.includes('water')) return Droplet;
  if (lower.includes('garden')) return Trees;
  if (lower.includes('plant')) return Sprout;
  if (lower.includes('open space')) return Maximize2;
  if (lower.includes('bank') || lower.includes('finance')) return Landmark;
  return CheckCircle2;
}

interface ProjectDetailClientProps {
  project: Project;
}

export default function ProjectDetailClient({ project }: ProjectDetailClientProps) {
  const [siteVisitOpen, setSiteVisitOpen] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [layoutLightboxOpen, setLayoutLightboxOpen] = useState(false);
  const [layoutZoom, setLayoutZoom] = useState(1);
  const [locationLightboxOpen, setLocationLightboxOpen] = useState(false);
  const settings = useSiteSettings();

  // Combine cover image and all uploaded gallery images into one unified list
  const allPhotos: string[] = Array.from(
    new Set([project.image, ...(project.gallery || [])].filter(Boolean) as string[])
  );

  const isUpcoming = project.status === 'coming-soon' || project.status === 'pre-launch';
  const formattedRate = formatPricePerSqft(project.pricePerSqft, {
    withUnit: true,
    soldFallback: project.status === 'sold' ? 'Sold Out' : 'Price on Application',
  });
  const plotSummary = formatPlotSizesSummary(project.plotSizes, {
    withUnit: true,
    includeCount: true,
  });

  // Separate structured project detail categories from Location Advantages (Study / Work / Unwind)
  const {
    reraDetails,
    layoutSpecs,
    financingDetails,
    locationLandmarks,
    categorizedDetails,
    uncategorizedDetails,
  } = React.useMemo(() => {
    const items = project.additionalDetails || [];
    const rera: AdditionalDetail[] = [];
    const layout: AdditionalDetail[] = [];
    const financing: AdditionalDetail[] = [];
    const landmarks: AdditionalDetail[] = [];
    const generalCatGroups = new Map<string, AdditionalDetail[]>();
    const uncategorized: AdditionalDetail[] = [];

    for (const item of items) {
      const rawCat = item.category?.trim() || '';
      const lower = rawCat.toLowerCase();
      if (lower === 'rera details') {
        rera.push(item);
      } else if (lower === 'layout specs') {
        layout.push(item);
      } else if (lower === 'financing') {
        financing.push(item);
      } else if (lower === 'location landmarks') {
        landmarks.push(item);
      } else if (rawCat && !RESERVED_DETAIL_CATEGORIES.has(lower)) {
        if (!generalCatGroups.has(rawCat)) generalCatGroups.set(rawCat, []);
        generalCatGroups.get(rawCat)!.push(item);
      } else if (!rawCat) {
        uncategorized.push(item);
      }
    }

    const categorized =
      generalCatGroups.size > 0
        ? Array.from(generalCatGroups.entries()).map(([category, entries]) => ({
            category,
            entries,
          }))
        : null;

    return {
      reraDetails: rera,
      layoutSpecs: layout,
      financingDetails: financing,
      locationLandmarks: landmarks,
      categorizedDetails: categorized,
      uncategorizedDetails: uncategorized,
    };
  }, [project.additionalDetails]);

  const plotRows = project.plotAreaRows || [];
  const halfPlotRows = Math.ceil(plotRows.length / 2);
  const leftPlotRows = plotRows.slice(0, halfPlotRows);
  const rightPlotRows = plotRows.slice(halfPlotRows);

  // Keyboard navigation & body scroll lock for lightboxes
  useEffect(() => {
    if (!lightboxOpen && !layoutLightboxOpen && !locationLightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setLayoutLightboxOpen(false);
        setLocationLightboxOpen(false);
      }
      if (lightboxOpen) {
        if (e.key === 'ArrowRight') setLightboxIndex((prev) => (prev + 1) % allPhotos.length);
        if (e.key === 'ArrowLeft') setLightboxIndex((prev) => (prev - 1 + allPhotos.length) % allPhotos.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [lightboxOpen, layoutLightboxOpen, locationLightboxOpen, allPhotos.length]);

  return (
    <div className="bg-[#FAF8F5] text-[#141414]">
      {/* 01 Hero Header */}
      <section className="relative min-h-[70vh] lg:min-h-[85vh] w-full flex flex-col justify-between pt-32 pb-12 overflow-hidden bg-[#141414] text-[#FAF8F5]">
        {/* Real project imagery or architectural backdrop */}
        <div className="absolute inset-0 z-0">
          {project.image ? (
            <>
              <Image
                src={project.image}
                alt={project.name}
                fill
                priority
                className="object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/60 to-[#141414]/80" />
            </>
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#111714] via-[#152B1F] to-[#111714]">
              <div
                className="absolute inset-0 opacity-15 pointer-events-none"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(250,249,246,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(250,249,246,0.16) 1px, transparent 1px)',
                  backgroundSize: '48px 48px',
                }}
              />
            </div>
          )}
        </div>

        {/* Top Breadcrumb Nav */}
        <div className="relative z-10 max-w-[1520px] mx-auto px-6 md:px-12 w-full">
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#FAF8F5]/70 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#6E745F]" />
            <span>Back to All Developments</span>
          </Link>
        </div>

        {/* Hero Narrative */}
        <div className="relative z-10 max-w-[1520px] mx-auto px-6 md:px-12 w-full my-auto py-8">
          <div className="max-w-4xl space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`px-3 py-1 text-[10px] uppercase tracking-widest font-bold shadow-xs ${
                  isUpcoming
                    ? 'bg-[#E5F0EB] text-[#176B4D] border border-[#139D46]/30'
                    : project.status === 'sold'
                    ? 'bg-[#111714] text-white border border-white/20'
                    : 'bg-[#139D46] text-white border border-[#139D46]'
                }`}
              >
                {getStatusLabel(project.status, 'detail')}
              </span>

              <span className="px-3 py-1 text-[10px] uppercase tracking-widest font-medium bg-white/10 text-white border border-white/15">
                {project.area}
              </span>

              {project.rera && (
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider bg-black/90 text-white rounded-md shadow-md border border-white/25">
                  <ShieldCheck className="w-4 h-4 text-white" strokeWidth={2.5} />
                  <span>MahaRERA: <strong className="font-mono text-white tracking-widest font-extrabold">{project.rera}</strong></span>
                </span>
              )}
            </div>

            <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-semibold tracking-[-0.03em] leading-[0.96] text-[#FAF8F5] uppercase">
              {project.name}
            </h1>

            <p className="text-base sm:text-lg text-[#FAF8F5]/80 max-w-2xl font-light leading-relaxed">
              {project.location}
              {project.approvals.length > 0 ? ` · ${project.approvals.join(', ')}` : ''}
            </p>

            <div className="pt-4 flex flex-wrap items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => setSiteVisitOpen(true)}
                className="btn-primary-dark text-xs px-6 sm:px-8 min-h-[46px] tracking-[0.12em] cursor-pointer w-full sm:w-auto"
              >
                Schedule Site Visit
              </button>

              <a
                href={`${settings.whatsappUrl}?text=${encodeURIComponent(`Hello, I would like to inquire about ${project.name} in ${project.location}.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline-paper text-xs px-6 sm:px-8 min-h-[46px] tracking-[0.12em] w-full sm:w-auto"
              >
                Inquire on WhatsApp
              </a>

              {allPhotos.length > 1 && (
                <a
                  href="#project-photos"
                  className="inline-flex items-center justify-center gap-2 text-xs px-6 min-h-[46px] tracking-[0.12em] bg-white/10 hover:bg-white/20 text-white border border-white/25 backdrop-blur-xs transition-colors cursor-pointer w-full sm:w-auto"
                >
                  <Camera className="w-3.5 h-3.5 text-white/90" />
                  <span>View All Photos ({allPhotos.length})</span>
                </a>
              )}

              {project.layoutImageUrl && (
                <a
                  href="#project-layout-plan"
                  className="inline-flex items-center justify-center gap-2 text-xs px-6 min-h-[46px] tracking-[0.12em] bg-[#139D46] hover:bg-[#10853B] text-white border border-[#139D46] transition-colors cursor-pointer w-full sm:w-auto"
                >
                  <MapIcon className="w-3.5 h-3.5 text-white" />
                  <span>View Layout Plan</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Hero Bottom Spec Bar */}
        <div className="relative z-10 max-w-[1520px] mx-auto px-6 md:px-12 w-full pt-8 border-t border-[#FAF8F5]/10 grid grid-cols-2 sm:grid-cols-4 gap-6 text-xs">
          <div>
            <span className="text-[10px] uppercase font-mono tracking-wider text-white/60 block">
              {isUpcoming ? 'Special Rate' : 'Benchmark Rate'}
            </span>
            <span className="text-sm sm:text-base font-display font-medium text-white mt-1 block">
              {formattedRate}
            </span>
          </div>

          <div>
            <span className="text-[10px] uppercase font-mono tracking-wider text-white/60 block">
              Plot Configurations
            </span>
            <span className="text-sm sm:text-base font-display font-medium text-white mt-1 block">
              {plotSummary || 'Multiple Plot Sizes'}
            </span>
          </div>

          <div>
            <span className="text-[10px] uppercase font-mono tracking-wider text-white/60 block">
              {project.approvals.length > 0 ? 'Approvals' : 'Registration'}
            </span>
            <span className="text-sm sm:text-base font-display font-medium text-white mt-1 block">
              {project.approvals.length > 0
                ? project.approvals.join(' & ')
                : project.rera
                ? `MahaRERA ${project.rera}`
                : 'Layout Sanctioned'}
            </span>
          </div>

          <div>
            <span className="text-[10px] uppercase font-mono tracking-wider text-white/60 block">
              Financing
            </span>
            <span className="text-sm sm:text-base font-display font-medium text-white mt-1 block">
              {project.loanEligible === true
                ? 'Bank Finance Available'
                : typeof project.loanEligible === 'string'
                ? project.loanEligible
                : 'Direct Consultation'}
            </span>
          </div>
        </div>
      </section>

      {/* 02 On-Location Property Photos & Gallery (IMMEDIATELY BELOW HERO HEADER) */}
      {allPhotos.length > 0 && (
        <section id="project-photos" className="py-12 md:py-18 bg-white border-b border-[#141414]/10">
          <div className="max-w-[1520px] mx-auto px-6 md:px-12 space-y-6">
            {/* Gallery Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#141414]/10">
              <div>
                <span className="editorial-label text-[#6E745F]">Visual Documentation</span>
                <h2 className="font-display font-medium text-2xl sm:text-3xl text-[#141414] tracking-[-0.03em] uppercase">
                  Property Imagery &amp; Real Site Photos
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <span className="px-3 py-1.5 text-xs font-mono font-bold uppercase tracking-wider bg-[#FAF8F5] border border-[#141414]/15 text-[#141414] rounded-md">
                  {allPhotos.length} {allPhotos.length === 1 ? 'Photo' : 'Photos'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setLightboxIndex(activePhotoIndex);
                    setLightboxOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-mono uppercase tracking-wider bg-[#141414] text-white hover:bg-black transition-colors rounded-md cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Fullscreen View</span>
                </button>
              </div>
            </div>

            {/* Main Stage Image Viewer */}
            <div className="relative w-full aspect-[4/3] sm:aspect-[16/9] md:aspect-[21/9] max-h-[620px] bg-[#141414] overflow-hidden rounded-2xl border border-[#141414]/15 shadow-sm group">
              <Image
                src={allPhotos[activePhotoIndex]}
                alt={`${project.name} photo ${activePhotoIndex + 1}`}
                fill
                priority
                sizes="(max-width: 1520px) 100vw, 1520px"
                className={`${
                  allPhotos.length === 1 || allPhotos[activePhotoIndex]?.includes('devaki-nagari-2')
                    ? 'object-contain p-2 sm:p-4'
                    : 'object-cover'
                } transition-all duration-500`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

              {/* Bottom Info Bar */}
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white pointer-events-auto">
                <span className="px-3 py-1.5 text-xs font-mono font-medium bg-black/75 backdrop-blur-md border border-white/20 rounded-lg">
                  Photo {activePhotoIndex + 1} of {allPhotos.length}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setLightboxIndex(activePhotoIndex);
                    setLightboxOpen(true);
                  }}
                  className="px-3.5 py-1.5 text-xs font-mono uppercase tracking-wider bg-white/95 text-black hover:bg-white rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-md"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Enlarge</span>
                </button>
              </div>

              {/* Arrow Controls (for multiple photos) */}
              {allPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setActivePhotoIndex((prev) => (prev > 0 ? prev - 1 : allPhotos.length - 1))}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-md border border-white/20 transition-all opacity-90 hover:opacity-100 cursor-pointer shadow-lg"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePhotoIndex((prev) => (prev < allPhotos.length - 1 ? prev + 1 : 0))}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-md border border-white/20 transition-all opacity-90 hover:opacity-100 cursor-pointer shadow-lg"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </>
              )}
            </div>

            {/* Interactive Thumbnail Carousel Strip */}
            {allPhotos.length > 1 && (
              <div className="space-y-2">
                <p className="text-xs text-[#141414]/60 font-medium">
                  Click any thumbnail to preview on the main stage:
                </p>
                <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
                  {allPhotos.map((photo, index) => {
                    const isActive = index === activePhotoIndex;
                    return (
                      <button
                        key={photo + index}
                        type="button"
                        onClick={() => setActivePhotoIndex(index)}
                        className={`relative shrink-0 w-28 sm:w-36 aspect-[16/10] rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                          isActive
                            ? 'border-[#141414] ring-2 ring-[#141414]/25 scale-102 shadow-sm'
                            : 'border-[#141414]/15 opacity-70 hover:opacity-100 hover:border-[#141414]/40'
                        }`}
                      >
                        <Image
                          src={photo}
                          alt={`Thumbnail ${index + 1}`}
                          fill
                          sizes="144px"
                          className="object-cover"
                        />
                        {isActive && (
                          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 text-[9px] font-mono font-bold bg-[#141414] text-white rounded-xs">
                            Active
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 03 Project Overview & Long Description */}
      <section className="py-16 md:py-28 max-w-[1520px] mx-auto px-6 md:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-4 space-y-5">
            <span className="editorial-label">Overview & Thesis</span>
            <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#141414] uppercase">
              Strategic Plotted <br />
              <span className="text-[#141414]/65">Development.</span>
            </h2>

            {/* Prominent Pricing & Plot Range Card */}
            {project.pricePerSqft && (
              <div className="p-5 bg-[#F4F9F6] border border-[#139D46]/25 rounded-[12px] space-y-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#176B4D] block mb-1">
                    {isUpcoming ? 'Special Rate' : 'Rate Per Sq.Ft.'}
                  </span>
                  <div className="font-display text-2xl sm:text-3xl font-semibold text-[#111714]">
                    {formattedRate}
                  </div>
                </div>
                {plotSummary && (
                  <div className="pt-2.5 border-t border-[#139D46]/15">
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#56605A] block mb-0.5">
                      Plot Sizes
                    </span>
                    <span className="text-sm font-semibold text-[#111714]">
                      {plotSummary}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="pt-4 border-t border-[#141414]/10 space-y-3 text-xs text-[#141414]/65">
              <div className="flex justify-between py-1 border-b border-[#141414]/5">
                <span>Promoted By</span>
                <span className="font-medium text-[#141414]">Hey Investor Pvt. Ltd.</span>
              </div>
              <div className="flex justify-between items-center py-2.5 px-3 bg-white border border-[#141414] rounded-lg shadow-2xs gap-2">
                <span className="font-bold text-[#141414] text-xs flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#141414] shrink-0" strokeWidth={2.5} />
                  {project.rera ? 'Project MahaRERA' : 'Promoter MahaRERA'}
                </span>
                <span className="font-mono font-extrabold text-[#141414] text-xs sm:text-sm tracking-wide">
                  {project.rera || settings.mahaReraNumber}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#141414]/5 gap-4">
                <span>Classification</span>
                <span className="font-medium text-[#141414] text-right">{formatProjectTypeLabel(project.type)}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-6 text-sm md:text-base text-[#141414]/70 font-light leading-relaxed">
            <p className="text-lg md:text-xl font-display font-medium text-[#141414] leading-snug tracking-tight">
              {project.description}
            </p>
            {project.longDescription && (
              <p>
                {project.longDescription}
              </p>
            )}

            {/* Layout Specs & Bank Financing Summary (when structured metadata is present) */}
            {(layoutSpecs.length > 0 || financingDetails.length > 0) && (
              <div className="pt-2 space-y-4">
                {layoutSpecs.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    {layoutSpecs.map((spec) => (
                      <div
                        key={spec.label}
                        className="p-4 bg-white border border-[#E7E3DA] rounded-[10px] shadow-2xs"
                      >
                        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#56605A] block mb-1">
                          {spec.label}
                        </span>
                        <span className="font-display text-base sm:text-lg font-medium text-[#111714] block leading-snug">
                          {spec.value}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {financingDetails.length > 0 && (
                  <div className="p-4 sm:p-5 bg-[#F4F9F6] border border-[#139D46]/20 rounded-[12px] flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-[8px] bg-[#E5F0EB] text-[#139D46] flex items-center justify-center shrink-0 mt-0.5">
                      <Landmark className="w-4 h-4" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-sans text-xs sm:text-sm font-bold uppercase tracking-wider text-[#176B4D]">
                        {financingDetails[0].label}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#111714]/85 leading-relaxed font-normal">
                        {financingDetails[0].value}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            <p>
              Hey Investor Pvt. Ltd. shares available statutory documentation, layout drawings, and project disclosures transparently prior to plot reservation.
            </p>
          </div>
        </div>
      </section>

      {/* Location Map Section (from Brochure Page 1) */}
      {project.locationImageUrl && (
        <section
          id="project-location-map"
          className="py-14 md:py-24 bg-[#FAF9F6] border-t border-[#E7E3DA]"
        >
          <div className="max-w-[1520px] mx-auto px-6 md:px-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E7E3DA]">
              <div className="max-w-2xl">
                <span className="text-[#139D46] text-[11px] md:text-[12px] font-bold font-sans uppercase tracking-[0.16em] block mb-2">
                  Location &amp; Connectivity
                </span>
                <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-medium tracking-tight text-[#111714] uppercase">
                  Location Map
                </h2>
                <p className="font-sans text-sm sm:text-base text-[#56605A] mt-2 leading-relaxed">
                  Official site location map showing corridor connectivity and surrounding landmarks at {project.location}.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setLocationLightboxOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] bg-white hover:bg-[#111714] text-[#111714] hover:text-white border border-[#E7E3DA] hover:border-[#111714] rounded-[8px] font-sans font-semibold text-xs sm:text-sm transition-colors cursor-pointer shrink-0 w-full sm:w-auto"
              >
                <Maximize2 className="w-4 h-4" />
                <span>Enlarge Location Map</span>
              </button>
            </div>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 bg-white border border-[#E7E3DA] rounded-[12px] p-3 sm:p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
                <button
                  type="button"
                  onClick={() => setLocationLightboxOpen(true)}
                  aria-label={`Enlarge location map for ${project.name}`}
                  className="relative block w-full overflow-hidden rounded-[8px] bg-[#FAF9F6] border border-[#E7E3DA] cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-[#139D46]"
                >
                  <Image
                    src={project.locationImageUrl}
                    alt={`${project.name} in ${project.location} — Official Location Map`}
                    width={1425}
                    height={1900}
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    quality={90}
                    className="w-full h-auto max-h-[680px] object-contain mx-auto block"
                  />
                </button>
              </div>

              <div className="lg:col-span-5 space-y-5">
                <div className="bg-white border border-[#E7E3DA] rounded-[12px] p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] space-y-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#139D46] block mb-1">
                      Site Address
                    </span>
                    <p className="font-display text-lg font-medium text-[#111714] leading-snug">
                      {project.location}
                    </p>
                  </div>

                  {locationLandmarks.length > 0 && (
                    <div className="pt-4 border-t border-[#E7E3DA] space-y-3">
                      <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#56605A] block">
                        Key Map Landmarks &amp; Routes
                      </span>
                      <ul className="space-y-2.5">
                        {locationLandmarks.map((item) => (
                          <li
                            key={item.label}
                            className="flex items-start justify-between gap-3 text-sm"
                          >
                            <span className="flex items-start gap-2 font-medium text-[#111714]">
                              <MapPin className="w-4 h-4 text-[#139D46] shrink-0 mt-0.5" />
                              <span>{item.label}</span>
                            </span>
                            <span className="text-xs text-[#56605A] text-right shrink-0">
                              {item.value}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Project Layout Plan */}
      {project.layoutImageUrl && (
        <section
          id="project-layout-plan"
          className="py-14 md:py-24 bg-white border-y border-[#E7E3DA]"
        >
          <div className="max-w-[1520px] mx-auto px-6 md:px-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E7E3DA]">
              <div className="max-w-2xl">
                <span className="text-[#139D46] text-[11px] md:text-[12px] font-bold font-sans uppercase tracking-[0.16em] block mb-2">
                  Master Plan &amp; Plot Arrangement
                </span>
                <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-medium tracking-tight text-[#111714] uppercase">
                  Project Layout Plan
                </h2>
                <p className="font-sans text-sm sm:text-base text-[#56605A] mt-2 leading-relaxed">
                  Explore the thoughtfully planned residential layout, plot arrangements and internal road network.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setLayoutZoom(1);
                  setLayoutLightboxOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] bg-[#139D46] hover:bg-[#0A3D2A] text-white rounded-[8px] font-sans font-semibold text-xs sm:text-sm transition-colors shadow-sm cursor-pointer shrink-0 w-full sm:w-auto"
              >
                <Maximize2 className="w-4 h-4" />
                <span>View Full Layout</span>
              </button>
            </div>

            <div className="mt-8 bg-[#FAF9F6] border border-[#E7E3DA] rounded-[12px] p-3 sm:p-5 md:p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
              <button
                type="button"
                onClick={() => {
                  setLayoutZoom(1);
                  setLayoutLightboxOpen(true);
                }}
                aria-label={`Open full layout plan for ${project.name}`}
                className="relative block w-full overflow-hidden rounded-[8px] bg-white border border-[#E7E3DA] group cursor-zoom-in text-left focus:outline-none focus:ring-2 focus:ring-[#139D46]"
              >
                <Image
                  src={project.layoutImageUrl}
                  alt={`${project.name} in ${project.location} — Residential layout plan showing plot arrangements, internal road widths, and area statement`}
                  width={project.layoutImageUrl.includes('devaki-nagari-2') ? 1433 : 1024}
                  height={project.layoutImageUrl.includes('devaki-nagari-2') ? 1900 : 682}
                  sizes="(max-width: 768px) 100vw, (max-width: 1520px) 92vw, 1400px"
                  quality={90}
                  className="w-auto max-w-full max-h-[820px] h-auto mx-auto object-contain block transition-transform duration-500 group-hover:scale-[1.01]"
                />
              </button>

              <div className="mt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#56605A]">
                <span>
                  Complete residential layout plan preserving plot numbering, road geometry, and area statement.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setLayoutZoom(1);
                    setLayoutLightboxOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#139D46] hover:text-[#0A3D2A] transition-colors cursor-pointer w-fit"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>Click layout to enlarge &amp; zoom</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 04 Location Advantages Section (Categorized Study / Work / Unwind OR Flat Matrix) */}
      {categorizedDetails && categorizedDetails.length > 0 && (
        <section className="py-16 md:py-24 bg-[#FAF9F6] border-y border-[#E7E3DA]">
          <div className="max-w-[1520px] mx-auto px-6 md:px-12">
            <div className="max-w-2xl space-y-3 pb-10">
              <span className="text-[#139D46] text-[11px] md:text-[12px] font-bold font-sans uppercase tracking-[0.16em] block">
                Location Advantages
              </span>
              <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-medium tracking-tight text-[#111714]">
                Connected to <span className="text-[#139D46]">Study, Work &amp; Unwind</span>
              </h2>
              <p className="text-sm text-[#56605A] leading-relaxed">
                Everyday schools, employment centers, and recreational destinations accessible from {project.name}.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {categorizedDetails.map(({ category, entries }) => {
                const lower = category.toLowerCase();
                const CategoryIcon =
                  lower === 'study'
                    ? GraduationCap
                    : lower === 'work'
                    ? Briefcase
                    : lower === 'unwind'
                    ? Trees
                    : MapPin;

                const uniqueClaims = Array.from(
                  new Set(entries.map((e) => e.value.trim()).filter(Boolean))
                );
                const sharedClaim = uniqueClaims.length === 1 ? uniqueClaims[0] : null;

                return (
                  <div
                    key={category}
                    className="bg-white border border-[#E7E3DA] rounded-[12px] p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col"
                  >
                    <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E7E3DA]">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-[10px] bg-[#E5F0EB] text-[#139D46] flex items-center justify-center shrink-0">
                          <CategoryIcon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-display text-xl font-medium text-[#111714] uppercase tracking-tight">
                            {category}
                          </h3>
                          {sharedClaim && (
                            <p className="text-xs font-semibold text-[#176B4D] flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3 shrink-0" />
                              <span>{sharedClaim}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <ul className="pt-4 space-y-3 flex-grow">
                      {entries.map((entry) => (
                        <li
                          key={`${category}-${entry.label}`}
                          className="flex items-start justify-between gap-3 text-sm text-[#111714]"
                        >
                          <div className="flex items-start gap-2.5">
                            <CheckCircle2 className="w-4 h-4 text-[#139D46] shrink-0 mt-0.5" />
                            <span className="font-medium leading-snug">{entry.label}</span>
                          </div>
                          {!sharedClaim && entry.value && (
                            <span className="text-xs text-[#56605A] shrink-0 text-right">
                              {entry.value}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {uncategorizedDetails.length > 0 && (
        <section className="py-16 md:py-24 bg-[#FAF8F5] border-y border-[#141414]/10">
          <div className="max-w-[1520px] mx-auto px-6 md:px-12">
            <div className="max-w-2xl space-y-3 pb-12">
              <span className="editorial-label">Vicinity & Connectivity</span>
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#141414] uppercase">
                Proximity to key anchors.
              </h2>
              <p className="text-xs text-[#141414]/65 uppercase tracking-wider font-mono">
                Verified ground distances from site entrance.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {uncategorizedDetails.map((item) => (
                <div
                  key={item.label}
                  className="p-5 bg-white border border-[#141414]/15 space-y-2 shadow-2xs"
                >
                  <span className="text-[10px] uppercase font-mono tracking-wider text-[#141414]/60 block">
                    {item.label}
                  </span>
                  <strong className="font-display text-xl sm:text-2xl font-semibold text-[#141414] block">
                    {item.value}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Plot Area Statement Table */}
      {plotRows.length > 0 && (
        <section
          id="plot-area-statement"
          className="py-14 md:py-24 bg-[#FAF9F6] border-b border-[#E7E3DA]"
        >
          <div className="max-w-[1520px] mx-auto px-6 md:px-12 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E7E3DA]">
              <div className="max-w-2xl">
                <span className="text-[#139D46] text-[11px] md:text-[12px] font-bold font-sans uppercase tracking-[0.16em] block mb-2">
                  Area Statement
                </span>
                <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-medium tracking-tight text-[#111714] uppercase">
                  Plot-Wise Area Schedule
                </h2>
                <p className="font-sans text-sm sm:text-base text-[#56605A] mt-2 leading-relaxed">
                  Exact plot numbers and areas in square metres and square feet as published in the official layout brochure.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] bg-[#E5F0EB] border border-[#139D46]/20 text-xs font-bold text-[#176B4D] w-fit shrink-0">
                <span>Total Sanctioned Plots: {plotRows.length}</span>
              </div>
            </div>

            {/* Mobile & Tablet: Unified Responsive Table */}
            <div className="lg:hidden bg-white border border-[#E7E3DA] rounded-[12px] overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
              <div className="overflow-x-auto">
                <table className="min-w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#111714] text-[#FAF9F6] text-[11px] uppercase tracking-wider font-sans">
                      <th className="px-4 py-3 font-semibold">Plot No.</th>
                      <th className="px-4 py-3 font-semibold text-right">Area (Sq. Mt.)</th>
                      <th className="px-4 py-3 font-semibold text-right">Area (Sq. Ft.)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E3DA] text-sm">
                    {plotRows.map((row, idx) => (
                      <tr
                        key={row.plotNo}
                        className={idx % 2 === 1 ? 'bg-[#FAF9F6]' : 'bg-white'}
                      >
                        <td className="px-4 py-2.5 font-mono font-bold text-[#111714]">
                          {row.plotNo}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[#56605A] text-right">
                          {row.areaSqMt}
                        </td>
                        <td className="px-4 py-2.5 font-mono font-semibold text-[#176B4D] text-right">
                          {row.areaSqFt}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Desktop: Dual-Column Side-by-Side Schedule (matching brochure clarity) */}
            <div className="hidden lg:grid lg:grid-cols-2 gap-6">
              {[leftPlotRows, rightPlotRows].map((group, gIdx) => (
                <div
                  key={gIdx}
                  className="bg-white border border-[#E7E3DA] rounded-[12px] overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.03)]"
                >
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#111714] text-[#FAF9F6] text-[11px] uppercase tracking-wider font-sans">
                        <th className="px-5 py-3.5 font-semibold">Plot No.</th>
                        <th className="px-5 py-3.5 font-semibold text-right">Area in Sq. Mt.</th>
                        <th className="px-5 py-3.5 font-semibold text-right">Area in Sq. Ft.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7E3DA] text-sm">
                      {group.map((row, idx) => (
                        <tr
                          key={row.plotNo}
                          className={`${
                            idx % 2 === 1 ? 'bg-[#FAF9F6]' : 'bg-white'
                          } hover:bg-[#F4F9F6] transition-colors`}
                        >
                          <td className="px-5 py-2.5 font-mono font-bold text-[#111714]">
                            Plot {row.plotNo}
                          </td>
                          <td className="px-5 py-2.5 font-mono text-[#56605A] text-right">
                            {row.areaSqMt}
                          </td>
                          <td className="px-5 py-2.5 font-mono font-semibold text-[#176B4D] text-right">
                            {row.areaSqFt}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 05 Amenities & On-Site Civil Infrastructure */}
      {project.features && project.features.length > 0 && (
        <section className="py-16 md:py-28 max-w-[1520px] mx-auto px-6 md:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-4 space-y-4">
              <span className="text-[#139D46] text-[11px] font-bold uppercase tracking-[0.16em] block">
                Site Development
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#111714] uppercase">
                Infrastructure &amp; <br />
                <span className="text-[#56605A]">layout amenities.</span>
              </h2>
              <p className="text-sm text-[#56605A] leading-relaxed">
                Planned internal infrastructure, utilities, and green open spaces across the layout.
              </p>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
              {project.features.map((feature) => {
                const AmenityIcon = getAmenityIcon(feature);
                return (
                  <div
                    key={feature}
                    className="p-4 bg-white border border-[#E7E3DA] rounded-[10px] flex items-center gap-3 shadow-2xs hover:border-[#139D46]/40 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-[8px] bg-[#E5F0EB] flex items-center justify-center shrink-0">
                      <AmenityIcon className="w-4 h-4 text-[#139D46]" />
                    </div>
                    <span className="text-sm font-medium text-[#111714]">
                      {feature}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Dedicated MahaRERA Registration Details & Official PDF Documents */}
      {(reraDetails.length > 0 || (project.documents && project.documents.length > 0)) && (
        <section
          id="rera-documents"
          className="py-16 md:py-24 bg-[#FAF9F6] border-t border-[#E7E3DA]"
        >
          <div className="max-w-[1520px] mx-auto px-6 md:px-12 space-y-10">
            <div className="max-w-3xl space-y-3">
              <span className="text-[#139D46] text-[11px] md:text-[12px] font-bold font-sans uppercase tracking-[0.16em] block">
                Regulatory Transparency &amp; Dossier
              </span>
              <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-medium tracking-tight text-[#111714] uppercase">
                MahaRERA Registration &amp; Official Documents
              </h2>
              <p className="font-sans text-sm sm:text-base text-[#56605A] leading-relaxed">
                Project registration particulars verified directly from the Maharashtra Real Estate Regulatory Authority (Form &apos;C&apos;) certificate.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* RERA Details Table Card */}
              {reraDetails.length > 0 && (
                <div className="lg:col-span-7 bg-white border border-[#E7E3DA] rounded-[12px] p-6 sm:p-8 shadow-[0_4px_20px_rgba(0,0,0,0.03)] space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E7E3DA]">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-[10px] bg-[#111714] text-white flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#56605A] block">
                          Project MahaRERA Number
                        </span>
                        <span className="font-mono text-base sm:text-lg font-extrabold text-[#111714]">
                          {project.rera}
                        </span>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-[6px] bg-[#E5F0EB] text-[#176B4D] text-[11px] font-bold uppercase tracking-wider border border-[#139D46]/20">
                      Form &apos;C&apos; Registered
                    </span>
                  </div>

                  <dl className="divide-y divide-[#E7E3DA]">
                    {reraDetails.map((detail) => (
                      <div
                        key={detail.label}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4"
                      >
                        <dt className="text-xs font-semibold uppercase tracking-wider text-[#56605A]">
                          {detail.label}
                        </dt>
                        <dd className="text-sm font-semibold text-[#111714] sm:text-right">
                          {detail.value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div className="p-4 rounded-[8px] bg-[#FAF9F6] border border-[#E7E3DA] text-xs text-[#56605A] leading-relaxed">
                    <strong className="text-[#111714]">Important RERA Note:</strong> Registration under MahaRERA Form &apos;C&apos; ({project.rera}) is valid subject to statutory conditions, including the promoter obtaining all pending approvals from competent authorities. Official Hey Investor Pvt. Ltd. MahaRERA Agent Registration: <span className="font-mono font-semibold text-[#111714]">{settings.mahaReraNumber}</span>.
                  </div>
                </div>
              )}

              {/* Official PDF Documents Card */}
              {project.documents && project.documents.length > 0 && (
                <div
                  className={`${
                    reraDetails.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'
                  } bg-white border border-[#E7E3DA] rounded-[12px] p-6 sm:p-8 shadow-[0_4px_20px_rgba(0,0,0,0.03)] space-y-5`}
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#139D46] block mb-1">
                      Official PDF Records
                    </span>
                    <h3 className="font-display text-xl sm:text-2xl font-medium text-[#111714]">
                      Certificates &amp; Brochure
                    </h3>
                    <p className="text-xs sm:text-sm text-[#56605A] mt-1">
                      Review or download the original official documents for your independent verification.
                    </p>
                  </div>

                  <div className="space-y-3.5">
                    {project.documents.map((doc, idx) => (
                      <div
                        key={doc.id || doc.fileUrl || idx}
                        className="p-4 rounded-[10px] border border-[#E7E3DA] bg-[#FAF9F6] space-y-3"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-[8px] bg-[#E5F0EB] text-[#139D46] flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-[#111714] leading-snug">
                              {doc.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              <span className="text-[10px] uppercase tracking-wider font-mono text-[#56605A]">
                                {doc.documentType === 'rera_certificate'
                                  ? 'MahaRERA Certificate (PDF)'
                                  : doc.documentType === 'brochure'
                                  ? 'Official Brochure (PDF)'
                                  : 'Official Document (PDF)'}
                              </span>
                              {doc.verified && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#176B4D] bg-[#E5F0EB] px-2 py-0.5 rounded">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Verified Record
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <a
                            href={doc.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[40px] px-3 flex items-center justify-center gap-1.5 rounded-[8px] border border-[#E7E3DA] bg-white hover:border-[#111714] text-xs font-semibold text-[#111714] transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>View PDF</span>
                          </a>
                          <a
                            href={doc.fileUrl}
                            download
                            className="min-h-[40px] px-3 flex items-center justify-center gap-1.5 rounded-[8px] bg-[#139D46] hover:bg-[#0A3D2A] text-xs font-semibold text-white transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/95 backdrop-blur-md"
          onClick={() => setLightboxOpen(false)}
        >
          {/* Top Bar */}
          <div 
            className="absolute top-4 left-6 right-6 flex items-center justify-between text-white z-10"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-xs font-mono font-bold tracking-wider px-3 py-1.5 rounded-md bg-white/10 backdrop-blur-md border border-white/20">
              Photo {lightboxIndex + 1} of {allPhotos.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              title="Close (Esc)"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Main Image */}
          <div 
            className="relative max-w-6xl max-h-[85vh] w-full h-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={allPhotos[lightboxIndex]}
              alt={`Photo ${lightboxIndex + 1}`}
              fill
              className="object-contain"
            />
          </div>

          {/* Lightbox Prev / Next Arrows */}
          {allPhotos.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((prev) => (prev > 0 ? prev - 1 : allPhotos.length - 1));
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-white/25 text-white backdrop-blur-md border border-white/20 transition-all cursor-pointer"
                title="Previous (Left Arrow)"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((prev) => (prev < allPhotos.length - 1 ? prev + 1 : 0));
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-white/25 text-white backdrop-blur-md border border-white/20 transition-all cursor-pointer"
                title="Next (Right Arrow)"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}
        </div>
      )}

      {/* Location Map Fullscreen Lightbox Modal */}
      {locationLightboxOpen && project.locationImageUrl && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/95 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={`${project.name} Location Map`}
          onClick={() => setLocationLightboxOpen(false)}
        >
          <div
            className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-white/15 bg-black/80 text-white shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="text-xs sm:text-sm font-display font-medium text-white">
                {project.name} — Location Map
              </p>
              <p className="text-[11px] text-white/65">{project.location}</p>
            </div>
            <button
              type="button"
              onClick={() => setLocationLightboxOpen(false)}
              className="p-2 rounded-lg bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
              title="Close (Esc)"
              aria-label="Close location map view"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div
            className="flex-1 overflow-auto p-4 sm:p-6 flex items-center justify-center"
            onClick={() => setLocationLightboxOpen(false)}
          >
            <img
              src={project.locationImageUrl}
              alt={`${project.name} Official Location Map`}
              className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg shadow-2xl bg-white"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}

      {/* Layout Plan Fullscreen Lightbox Modal with Zoom */}
      {layoutLightboxOpen && project.layoutImageUrl && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/95 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={`${project.name} Full Layout Plan`}
          onClick={() => setLayoutLightboxOpen(false)}
        >
          {/* Top Controls Bar */}
          <div
            className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/15 bg-black/80 text-white shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-display font-medium text-white truncate">
                {project.name} — Project Layout Plan
              </p>
              <p className="text-[11px] text-white/65 truncate">
                {project.location}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLayoutZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                disabled={layoutZoom <= 1}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white disabled:opacity-40 transition-colors cursor-pointer"
                title="Zoom Out"
                aria-label="Zoom out layout"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-white/10 border border-white/15 min-w-[54px] text-center">
                {Math.round(layoutZoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setLayoutZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))))}
                disabled={layoutZoom >= 3}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white disabled:opacity-40 transition-colors cursor-pointer"
                title="Zoom In"
                aria-label="Zoom in layout"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              {layoutZoom > 1 && (
                <button
                  type="button"
                  onClick={() => setLayoutZoom(1)}
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                  title="Reset Zoom"
                  aria-label="Reset zoom"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setLayoutLightboxOpen(false)}
                className="p-2 rounded-lg bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer ml-1"
                title="Close (Esc)"
                aria-label="Close full layout view"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Scrollable / Zoomable Viewport */}
          <div
            className="flex-1 overflow-auto p-3 sm:p-6 flex items-start sm:items-center justify-center"
            onClick={() => setLayoutLightboxOpen(false)}
          >
            <div
              className="mx-auto my-auto"
              style={{
                width: layoutZoom === 1 ? 'min(100%, 1280px)' : `${layoutZoom * 100}%`,
                maxWidth: layoutZoom === 1 ? '1280px' : 'none',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={project.layoutImageUrl}
                alt={`${project.name} in ${project.location} — Enlarged Official Layout Plan`}
                className="w-full h-auto object-contain rounded-lg shadow-2xl bg-white"
              />
            </div>
          </div>
        </div>
      )}

      {/* 06 Private Inspection CTA */}
      <section className="py-20 md:py-28 bg-[#141414] text-[#FAF8F5]">
        <div className="max-w-4xl mx-auto px-6 text-center space-y-6">
          <span className="editorial-label text-[#FAF8F5]/50">Site Inspection</span>
          <h2 className="font-display font-semibold text-3xl sm:text-4xl md:text-5xl text-[#FAF8F5] tracking-[-0.03em] uppercase">
            Inspect {project.name} in person.
          </h2>
          <p className="text-xs sm:text-sm text-[#FAF8F5]/70 max-w-xl mx-auto leading-relaxed font-light">
            We provide coordinated site transport, legal dossier access, and plot demarcation inspections for serious investors and families.
          </p>
          <div className="pt-4 flex flex-wrap justify-center gap-4">
            <button
              type="button"
              onClick={() => setSiteVisitOpen(true)}
              className="btn-primary-dark text-xs px-8 py-3.5 tracking-[0.12em] cursor-pointer"
            >
              Book Private Inspection
            </button>
            <a
              href={`tel:${settings.phoneRaw}`}
              className="btn-outline-paper text-xs px-8 py-3.5 tracking-[0.12em]"
            >
              Call {settings.phone}
            </a>
          </div>
        </div>
      </section>

      {/* Site Visit Modal */}
      <SiteVisitModal
        isOpen={siteVisitOpen}
        onClose={() => setSiteVisitOpen(false)}
        defaultProjectSlug={project.slug}
      />
    </div>
  );
}

