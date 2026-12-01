export type DbProjectStatus =
  | 'available'
  | 'coming_soon'
  | 'pre_launch'
  | 'sold_out'
  | 'inactive';

export type NormalizedProjectStatus =
  | 'available'
  | 'coming-soon'
  | 'pre-launch'
  | 'sold'
  | 'inactive';

export function normalizeProjectStatus(status?: string | null): NormalizedProjectStatus {
  switch (status) {
    case 'coming_soon':
    case 'coming-soon':
      return 'coming-soon';
    case 'pre_launch':
    case 'pre-launch':
      return 'pre-launch';
    case 'sold_out':
    case 'sold':
      return 'sold';
    case 'inactive':
      return 'inactive';
    case 'available':
    default:
      return 'available';
  }
}

export function getStatusLabel(status?: string | null, variant: 'short' | 'detail' = 'short'): string {
  const normalized = normalizeProjectStatus(status);
  switch (normalized) {
    case 'coming-soon':
      return 'Coming Soon';
    case 'pre-launch':
      return 'Pre-Launch';
    case 'sold':
      return 'Sold Out';
    case 'inactive':
      return 'Inactive';
    case 'available':
    default:
      return variant === 'detail' ? 'Available For Registry' : 'Available';
  }
}

export function getStatusBadgeClasses(status?: string | null): string {
  const normalized = normalizeProjectStatus(status);
  switch (normalized) {
    case 'coming-soon':
      return 'bg-[#E5F0EB] text-[#176B4D] border border-[#176B4D]/25';
    case 'pre-launch':
      return 'bg-[#176B4D] text-white border border-[#176B4D]';
    case 'sold':
      return 'bg-[#111714] text-white border border-[#111714]';
    case 'inactive':
      return 'bg-gray-100 text-gray-600 border border-gray-200';
    case 'available':
    default:
      return 'bg-[#139D46] text-white border border-[#139D46]';
  }
}

export function formatPricePerSqft(
  pricePerSqft?: string | number | null,
  options: { withUnit?: boolean; soldFallback?: string } = {}
): string {
  const { withUnit = false, soldFallback = 'Price on Request' } = options;
  if (pricePerSqft === null || pricePerSqft === undefined) {
    return soldFallback;
  }

  const raw = String(pricePerSqft).trim();
  if (!raw) {
    return soldFallback;
  }

  // Strip any existing rupee symbol or unit suffix so we never double-render "₹₹"
  const cleaned = raw
    .replace(/^₹\s*/g, '')
    .replace(/\/-\s*per\s*sq\.?\s*ft\.?$/i, '')
    .replace(/\/\s*sq\.?\s*ft\.?$/i, '')
    .trim();

  // Descriptive non-numeric labels (e.g. "Price on Request", "Sold Out") should render as-is without "₹"
  if (!/\d/.test(cleaned)) {
    return cleaned;
  }

  const numeric = Number(cleaned.replace(/,/g, ''));
  const formattedNumber =
    !Number.isNaN(numeric) && /^[\d,\s]+$/.test(cleaned)
      ? numeric.toLocaleString('en-IN')
      : cleaned;

  return withUnit ? `₹${formattedNumber} / sq.ft.` : `₹${formattedNumber}`;
}

export function formatPlotSizesSummary(
  plotSizes?: (string | number)[] | null,
  options: { withUnit?: boolean; includeCount?: boolean } = {}
): string {
  const { withUnit = true, includeCount = true } = options;
  if (!plotSizes || plotSizes.length === 0) return '';

  const list = plotSizes.map((s) => String(s).trim()).filter(Boolean);
  if (list.length === 0) return '';

  // For individual plot area tables (more than 4 entries), display a clean min–max range
  if (list.length > 4) {
    const nums = list
      .map((item) => Number(item.replace(/,/g, '')))
      .filter((n) => !Number.isNaN(n) && n > 0);

    if (nums.length > 0) {
      const min = Math.min(...nums).toLocaleString('en-IN', { maximumFractionDigits: 2 });
      const max = Math.max(...nums).toLocaleString('en-IN', { maximumFractionDigits: 2 });
      const range = min === max ? min : `${min} – ${max}`;
      const unitPart = withUnit ? ' sq.ft.' : '';
      const countPart = includeCount ? ` (${list.length} Plots)` : '';
      return `${range}${unitPart}${countPart}`;
    }
  }

  const formatted = list.map((item) => {
    const num = Number(item.replace(/,/g, ''));
    return !Number.isNaN(num) && /^\d+(\.\d+)?$/.test(item.trim())
      ? num.toLocaleString('en-IN')
      : item;
  });

  const joined = formatted.join(' / ');
  if (!withUnit) return joined;
  return /sq\.?\s*ft/i.test(joined) ? joined : `${joined} sq.ft.`;
}

export function parsePlotAreaRows(
  plotSizes?: { sizeSqFt: string; label?: string | null }[] | null
): { plotNo: string; areaSqMt: string; areaSqFt: string }[] {
  if (!plotSizes || plotSizes.length === 0) return [];

  const rows: { plotNo: string; areaSqMt: string; areaSqFt: string }[] = [];
  for (const item of plotSizes) {
    if (!item.label) continue;
    // Matches labels formatted like "Plot 1 | 127.726 Sq. Mt."
    const match = item.label.match(/Plot\s*([^|]+)\|\s*([\d,.]+)\s*(?:Sq\.?\s*Mt\.?|sq\.?\s*m\.?)/i);
    if (match) {
      rows.push({
        plotNo: match[1].trim(),
        areaSqMt: match[2].trim(),
        areaSqFt: String(item.sizeSqFt).trim(),
      });
    }
  }
  return rows;
}

export function formatProjectTypeLabel(projectType?: string | null): string {
  switch (projectType) {
    case 'commercial':
      return 'Commercial Plots';
    case 'residential_commercial':
    case 'mixed':
      return 'Residential + Commercial';
    case 'residential':
    default:
      return 'Residential Layout Plots';
  }
}

export function formatLoanEligibility(loanPercentage?: string | null): string | false {
  if (!loanPercentage) return false;
  const cleaned = loanPercentage
    .trim()
    .replace(/^yes\s*[—–\-:]\s*/i, '')
    .trim();
  if (!cleaned) return false;

  // If the stored value is purely numeric (e.g. "80" or "80%"), format as "80% Loan Available"
  const numericOnly = cleaned.replace(/%/g, '').trim();
  if (/^\d+(\.\d+)?$/.test(numericOnly)) {
    return `${numericOnly}% Loan Available`;
  }

  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}
