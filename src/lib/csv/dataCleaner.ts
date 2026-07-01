import { CanonicalField, CleanedRow, DataQualityTag, RawRow } from './types';
import { levenshteinScore } from './columnMapper';

// ENHANCEMENT: Anomaly webhook — when ANOMALY_LOSS rows exceed 5% of total,
// fire a POST to a configurable WEBHOOK_URL with the summary payload so ops
// teams can be alerted in real time without opening the dashboard.

// ENHANCEMENT: Streaming large files — for CSVs > 10 MB, switch to
// papaparse's streaming mode (step callback) piped through Node.js streams
// to avoid loading the entire file into memory at once.

/** Canonical categories accepted by the dashboard */
const CANONICAL_CATEGORIES = [
  'Technology',
  'Furniture',
  'Office Supplies',
  'Software',
  'Hardware',
];

/** Canonical regions accepted by the dashboard */
const CANONICAL_REGIONS = [
  'North America',
  'Europe',
  'Asia',
  'South America',
  'Middle East',
];

/** Common abbreviations / shorthand → canonical region */
const REGION_SHORTCUTS: Record<string, string> = {
  na: 'North America',
  us: 'North America',
  usa: 'North America',
  canada: 'North America',
  eu: 'Europe',
  uk: 'Europe',
  emea: 'Europe',
  apac: 'Asia',
  asiapacific: 'Asia',
  latam: 'South America',
  southamerica: 'South America',
  me: 'Middle East',
  mena: 'Middle East',
};

/** Month name → 1-based month number for manual date parsing */
const MONTH_MAP: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
  january: 1, february: 2, march: 3, april: 4, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
};

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Strip currency symbols, commas, and percentage signs from a raw numeric string.
 * Converts percentage values (e.g. "41.9%") to their decimal form (0.419).
 * Returns 0 for empty / null values.
 */
export function parseNumeric(raw: string | null | undefined): number {
  if (!raw || raw.toString().trim() === '') return 0;
  const str = raw.toString().trim();
  const isPercent = str.endsWith('%');
  const cleaned = str.replace(/[$₹€£,\s%]/g, '');
  const value = parseFloat(cleaned);
  if (isNaN(value)) return 0;
  return isPercent ? value / 100 : value;
}

/**
 * Normalize a raw date string to YYYY-MM-DD.
 * Handles: ISO 8601, YYYY/MM/DD, DD/MM/YYYY, MM-DD-YYYY, DD-MMM-YYYY,
 *          MMM DD YYYY, Unix timestamp (seconds or ms).
 * Returns null when the string cannot be parsed.
 */
export function normalizeDate(raw: string | null | undefined): string | null {
  if (!raw || raw.toString().trim() === '') return null;
  const str = raw.toString().trim();

  // Unix timestamp (numeric string)
  if (/^\d{10}$/.test(str)) {
    const d = new Date(parseInt(str, 10) * 1000);
    if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  if (/^\d{13}$/.test(str)) {
    const d = new Date(parseInt(str, 10));
    if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }

  // ISO 8601 / YYYY-MM-DD / YYYY/MM/DD
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[2], 10);
    const day = parseInt(isoMatch[3], 10);
    if (m >= 1 && m <= 12 && day >= 1 && day <= 31) {
      return `${y}-${pad2(m)}-${pad2(day)}`;
    }
  }

  // DD/MM/YYYY
  const dmySlash = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmySlash) {
    const day = parseInt(dmySlash[1], 10);
    const m = parseInt(dmySlash[2], 10);
    const y = parseInt(dmySlash[3], 10);
    // If day > 12, it must be DD/MM — otherwise assume DD/MM (European default)
    if (day >= 1 && day <= 31 && m >= 1 && m <= 12) {
      return `${y}-${pad2(m)}-${pad2(day)}`;
    }
  }

  // MM-DD-YYYY
  const mdyDash = str.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (mdyDash) {
    const m = parseInt(mdyDash[1], 10);
    const day = parseInt(mdyDash[2], 10);
    const y = parseInt(mdyDash[3], 10);
    if (m >= 1 && m <= 12 && day >= 1 && day <= 31) {
      return `${y}-${pad2(m)}-${pad2(day)}`;
    }
  }

  // DD-MMM-YYYY  (e.g. 25-Dec-2023)
  const dMonY = str.match(/^(\d{1,2})[-\s]([a-zA-Z]{3,9})[-\s](\d{4})$/);
  if (dMonY) {
    const day = parseInt(dMonY[1], 10);
    const m = MONTH_MAP[dMonY[2].toLowerCase()];
    const y = parseInt(dMonY[3], 10);
    if (m && day >= 1 && day <= 31) {
      return `${y}-${pad2(m)}-${pad2(day)}`;
    }
  }

  // MMM DD YYYY  (e.g. Dec 25 2023)
  const monDY = str.match(/^([a-zA-Z]{3,9})[-\s,]+(\d{1,2})[-\s,]+(\d{4})$/);
  if (monDY) {
    const m = MONTH_MAP[monDY[1].toLowerCase()];
    const day = parseInt(monDY[2], 10);
    const y = parseInt(monDY[3], 10);
    if (m && day >= 1 && day <= 31) {
      return `${y}-${pad2(m)}-${pad2(day)}`;
    }
  }

  // Last resort: let JS parse it
  const d = new Date(str);
  if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);

  return null;
}

/**
 * Convert a raw string to Title Case (each word capitalized).
 */
export function toTitleCase(str: string): string {
  return str
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Fuzzy-match a raw string against a list of canonical values.
 * Returns the best match if similarity ≥ minScore, otherwise returns null.
 */
function fuzzyMatch(
  raw: string,
  canonicals: string[],
  minScore = 60
): string | null {
  const normalized = raw.toLowerCase().replace(/[\s_\-.]/g, '');

  // Shortcut for known abbreviations (region only)
  if (REGION_SHORTCUTS[normalized]) return REGION_SHORTCUTS[normalized];

  let best: string | null = null;
  let bestScore = 0;

  for (const canon of canonicals) {
    const score = levenshteinScore(normalized, canon.toLowerCase().replace(/[\s_\-.]/g, ''));
    if (score > bestScore) {
      bestScore = score;
      best = canon;
    }
  }

  return bestScore >= minScore ? best : null;
}

// ---------------------------------------------------------------------------
// Main cleaning function
// ---------------------------------------------------------------------------

/**
 * Clean and normalize a single raw row using the provided header→field lookup.
 *
 * @param rawRow   - Original key/value pairs from papaparse
 * @param lookup   - Map of CSV header → CanonicalField (from buildMappingLookup)
 * @param seenKeys - Set of "productName|customerName|date|salesAmount" strings for duplicate detection
 * @returns A CleanedRow with dataQualityTags describing any issues found
 */
export function cleanRow(
  rawRow: RawRow,
  lookup: Record<string, CanonicalField>,
  seenKeys: Set<string>
): CleanedRow {
  // Build intermediate canonical→rawValue map
  const mapped: Partial<Record<CanonicalField, string>> = {};
  for (const [header, field] of Object.entries(lookup)) {
    if (rawRow[header] !== undefined) {
      mapped[field] = rawRow[header];
    }
  }

  const tags: DataQualityTag[] = [];

  // --- Numeric fields ---
  const salesAmount = parseNumeric(mapped.salesAmount);
  const costPrice = parseNumeric(mapped.costPrice);
  const quantity = parseNumeric(mapped.quantity);
  let profit = parseNumeric(mapped.profit);

  if (quantity < 0) tags.push('NEGATIVE_QUANTITY');

  // --- Profit auto-calculation ---
  const profitAutoCalc = mapped.profit === undefined || profit === 0;
  if (profitAutoCalc) {
    profit = salesAmount - costPrice;
    tags.push('PROFIT_AUTO_CALCULATED');
  }

  if (costPrice > salesAmount) tags.push('ANOMALY_LOSS');

  // --- Date ---
  const rawDate = mapped.date ?? '';
  const date = normalizeDate(rawDate);
  if (date === null && rawDate !== '') tags.push('DATE_INVALID');

  // --- String fields ---
  const productName = toTitleCase(mapped.productName ?? 'Unassigned Product');
  const customerName = toTitleCase(mapped.customerName ?? 'Retail Client');
  const rawRegion = toTitleCase(mapped.region ?? '');

  // Category fuzzy match
  const rawCategory = toTitleCase(mapped.category ?? '');
  let category = rawCategory;
  const matchedCategory = fuzzyMatch(rawCategory, CANONICAL_CATEGORIES);
  if (matchedCategory && matchedCategory !== rawCategory) {
    category = matchedCategory;
    tags.push('CATEGORY_REMAPPED');
  } else if (!matchedCategory && rawCategory === '') {
    category = 'General';
  }

  // Region fuzzy match
  let region = rawRegion;
  const matchedRegion = fuzzyMatch(rawRegion, CANONICAL_REGIONS);
  if (matchedRegion && matchedRegion !== rawRegion) {
    region = matchedRegion;
    tags.push('REGION_REMAPPED');
  } else if (!matchedRegion && rawRegion === '') {
    region = 'Global';
  }

  // --- Duplicate detection ---
  const dedupKey = `${productName}|${customerName}|${date ?? 'null'}|${salesAmount}`;
  if (seenKeys.has(dedupKey)) {
    tags.push('DUPLICATE_SUSPECTED');
  } else {
    seenKeys.add(dedupKey);
  }

  return {
    productName,
    category,
    quantity: Math.round(quantity),
    salesAmount,
    costPrice,
    profit,
    date,
    region,
    customerName,
    dataQualityTags: tags,
  };
}

/**
 * Clean an entire array of raw rows using the provided mapping lookup.
 * Tracks seen dedup-keys across all rows for duplicate detection.
 *
 * @param rawRows - All parsed rows from papaparse
 * @param lookup  - Confirmed header→field mapping from buildMappingLookup
 * @returns Array of CleanedRow objects
 */
export function cleanRows(
  rawRows: RawRow[],
  lookup: Record<string, CanonicalField>
): CleanedRow[] {
  const seenKeys = new Set<string>();
  return rawRows.map((row) => cleanRow(row, lookup, seenKeys));
}

/**
 * Check whether the profit column is effectively absent (all values zero or missing).
 * Used to decide whether to auto-calculate profit = salesAmount - costPrice.
 */
export function isProfitAbsent(rows: RawRow[], profitHeader: string | undefined): boolean {
  if (!profitHeader) return true;
  return rows.every((r) => !r[profitHeader] || parseNumeric(r[profitHeader]) === 0);
}
