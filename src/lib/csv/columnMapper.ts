import { CanonicalField, ColumnMapping } from './types';

// ENHANCEMENT: For ambiguous headers that score near the 70% threshold, this
// mapper could call an LLM endpoint (e.g. Claude claude-haiku-4-5-20251001) for a second opinion.
// Pass the header + surrounding context rows as examples for few-shot disambiguation.

/**
 * Known aliases for each canonical field.
 * Keys are lower-cased and stripped of all whitespace/separators for fast comparison.
 */
const FIELD_ALIASES: Record<CanonicalField, string[]> = {
  productName: [
    'productname', 'product', 'item', 'sku', 'skuname', 'itemname',
    'description', 'itemdescription', 'name', 'productdescription', 'skudescription',
  ],
  category: [
    'category', 'type', 'producttype', 'segment', 'dept', 'department',
    'class', 'group', 'genre', 'productcategory', 'itemtype',
  ],
  quantity: [
    'quantity', 'qty', 'units', 'count', 'volume', 'vol',
    'noofunits', 'amountofunits', 'pieces', 'numunits', 'numberofunits',
  ],
  salesAmount: [
    'salesamount', 'saleamount', 'revenue', 'totalsales', 'amt',
    'amount', 'total', 'sales', 'sellingprice', 'price', 'invoiceamount',
    'billedamount', 'grosssales', 'netsales',
  ],
  costPrice: [
    'costprice', 'cost', 'unitcost', 'purchaseprice', 'buyprice',
    'expense', 'cogs', 'costofgoods', 'costofgoodssold', 'landedcost',
  ],
  profit: [
    'profit', 'margin', 'net', 'gain', 'netprofit', 'grossprofit',
    'earnings', 'netmargin', 'profitmargin',
  ],
  date: [
    'date', 'saledate', 'transactiondate', 'period', 'time', 'day',
    'orderdate', 'invoicedate', 'timestamp', 'salestimestamp', 'txndate',
  ],
  region: [
    'region', 'area', 'location', 'territory', 'zone', 'market',
    'geography', 'country', 'city', 'state', 'salesregion', 'salesterritory',
  ],
  customerName: [
    'customername', 'customer', 'client', 'account', 'buyer', 'user',
    'member', 'contact', 'clientname', 'accountname', 'clientcompany',
  ],
};

/**
 * Compute Levenshtein edit distance between two strings.
 */
function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

/**
 * Normalize a raw CSV header for comparison:
 * lower-case + strip whitespace, underscores, hyphens, and dots.
 */
export function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[\s_\-.]/g, '');
}

/**
 * Return a 0–100 similarity score between two normalized strings.
 * Combines exact match, substring containment, and Levenshtein distance.
 * Exported so dataCleaner can reuse it for category/region fuzzy matching.
 */
export function levenshteinScore(normalized: string, alias: string): number {
  if (normalized === alias) return 100;
  if (normalized.includes(alias) || alias.includes(normalized)) return 85;
  const maxLen = Math.max(normalized.length, alias.length);
  if (maxLen === 0) return 100;
  const dist = levenshtein(normalized, alias);
  return Math.round((1 - dist / maxLen) * 100);
}

/**
 * Map an array of raw CSV headers to canonical schema fields using fuzzy matching.
 * Headers scoring below 50 are returned with mappedTo = null (unmappable).
 * Headers scoring 50–69 are flagged with needsReview = true.
 *
 * @param headers - Raw column header strings from the uploaded CSV
 * @returns One ColumnMapping per header
 */
export function mapColumns(headers: string[]): ColumnMapping[] {
  return headers.map((header) => {
    const normalized = normalizeHeader(header);
    let bestField: CanonicalField | null = null;
    let bestScore = 0;

    for (const [field, aliases] of Object.entries(FIELD_ALIASES) as [CanonicalField, string[]][]) {
      for (const alias of aliases) {
        const score = levenshteinScore(normalized, alias);
        if (score > bestScore) {
          bestScore = score;
          bestField = field as CanonicalField;
        }
      }
    }

    // Below 50 is too ambiguous — treat as unmappable
    if (bestScore < 50) {
      bestField = null;
      bestScore = 0;
    }

    return {
      detectedHeader: header,
      mappedTo: bestField,
      confidence: bestScore,
      needsReview: bestScore < 70,
    };
  });
}

/**
 * Build a lookup table from original CSV header → canonical field
 * using a confirmed (possibly user-edited) mapping array.
 * Headers with mappedTo = null are excluded (skipped columns).
 *
 * @param mappings - Confirmed ColumnMapping array after optional user review
 * @returns { originalHeader: canonicalField }
 */
export function buildMappingLookup(
  mappings: ColumnMapping[]
): Record<string, CanonicalField> {
  const lookup: Record<string, CanonicalField> = {};
  for (const m of mappings) {
    if (m.mappedTo !== null) {
      lookup[m.detectedHeader] = m.mappedTo;
    }
  }
  return lookup;
}
