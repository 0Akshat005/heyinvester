export type ProjectStatus = 'available' | 'sold' | 'coming-soon' | 'pre-launch' | 'inactive';
export type ProjectType = 'residential' | 'commercial' | 'mixed' | 'residential_commercial';

export interface AdditionalDetail {
  label: string;
  value: string;
  category?: string;
}

export interface ProjectPlotAreaRow {
  plotNo: string;
  areaSqMt: string;
  areaSqFt: string;
}

export interface ProjectDocumentItem {
  id?: string;
  title: string;
  documentType?: string | null;
  fileUrl: string;
  verified?: boolean | null;
}

export interface Project {
  slug: string;
  name: string;
  location: string;
  area: string;
  pricePerSqft: string | number | null;
  startingPriceDisplay?: string;
  plotSizes: (string | number)[];
  plotAreaRows?: ProjectPlotAreaRow[];
  type: ProjectType;
  status: ProjectStatus;
  approvals: string[];
  rera?: string;
  loanEligible: boolean | string;
  description: string;
  longDescription?: string;
  features: string[];
  additionalDetails?: AdditionalDetail[];
  image: string;
  layoutImageUrl?: string | null;
  locationImageUrl?: string | null;
  documents?: ProjectDocumentItem[];
  gallery?: string[];
  coordinates?: { lat: number; lng: number };
  featured?: boolean;
}

export interface InsightArticle {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImage: string;
  author: string;
  publishedAt: string;
  readTime?: string;
  tags: string[];
}

export interface TeamMember {
  name: string;
  initials: string;
  role: string;
  bio: string;
  image: string;
}

export interface SiteVisitRequest {
  fullName: string;
  phoneNumber: string;
  email?: string;
  projectSlug?: string;
  preferredDate?: string;
  message?: string;
  consent: boolean;
}
