import { parseNumeric, normalizeDate, toTitleCase, cleanRow } from '../../src/lib/csv/dataCleaner';
import { buildMappingLookup } from '../../src/lib/csv/columnMapper';
import { CanonicalField, ColumnMapping } from '../../src/lib/csv/types';

// Helper: build a simple lookup from header → canonical field
function makeLookup(pairs: [string, CanonicalField][]): Record<string, CanonicalField> {
  const mappings: ColumnMapping[] = pairs.map(([h, f]) => ({
    detectedHeader: h,
    mappedTo: f,
    confidence: 100,
    needsReview: false,
  }));
  return buildMappingLookup(mappings);
}

// ── parseNumeric ────────────────────────────────────────────────────────────

describe('parseNumeric', () => {
  it('strips dollar sign and commas', () => {
    expect(parseNumeric('$1,234.56')).toBe(1234.56);
  });

  it('strips euro sign', () => {
    expect(parseNumeric('€ 999.99')).toBeCloseTo(999.99);
  });

  it('strips rupee sign', () => {
    expect(parseNumeric('₹50000')).toBe(50000);
  });

  it('converts percentage string to decimal fraction', () => {
    expect(parseNumeric('41.9%')).toBeCloseTo(0.419);
  });

  it('returns 0 for empty string', () => {
    expect(parseNumeric('')).toBe(0);
  });

  it('returns 0 for null', () => {
    expect(parseNumeric(null)).toBe(0);
  });

  it('returns 0 for non-numeric garbage', () => {
    expect(parseNumeric('N/A')).toBe(0);
  });

  it('parses a plain number string', () => {
    expect(parseNumeric('4200')).toBe(4200);
  });
});

// ── normalizeDate ───────────────────────────────────────────────────────────

describe('normalizeDate', () => {
  it('parses ISO 8601 date string', () => {
    expect(normalizeDate('2024-03-15')).toBe('2024-03-15');
  });

  it('parses YYYY/MM/DD slash format', () => {
    expect(normalizeDate('2024/06/01')).toBe('2024-06-01');
  });

  it('parses DD/MM/YYYY format', () => {
    expect(normalizeDate('25/12/2023')).toBe('2023-12-25');
  });

  it('parses DD-MMM-YYYY format', () => {
    expect(normalizeDate('15-Jan-2024')).toBe('2024-01-15');
  });

  it('parses MMM DD YYYY format', () => {
    expect(normalizeDate('Mar 22 2023')).toBe('2023-03-22');
  });

  it('parses Unix timestamp (seconds)', () => {
    // 2024-01-01 00:00:00 UTC
    expect(normalizeDate('1704067200')).toBe('2024-01-01');
  });

  it('returns null for unparseable string', () => {
    expect(normalizeDate('not-a-date')).toBeNull();
  });

  it('returns null for empty string', () => {
    expect(normalizeDate('')).toBeNull();
  });
});

// ── profit auto-calculation & ANOMALY_LOSS ──────────────────────────────────

describe('cleanRow — profit logic', () => {
  const lookup = makeLookup([
    ['Product', 'productName'],
    ['Sales',   'salesAmount'],
    ['Cost',    'costPrice'],
    ['Qty',     'quantity'],
    ['Date',    'date'],
    ['Region',  'region'],
    ['Client',  'customerName'],
    ['Cat',     'category'],
  ]);

  it('auto-calculates profit when column is absent', () => {
    const row = cleanRow(
      { Product: 'Widget', Sales: '1000', Cost: '600', Qty: '5', Date: '2024-01-01', Region: 'Asia', Client: 'ACME', Cat: 'Technology' },
      lookup,
      new Set()
    );
    expect(row.profit).toBeCloseTo(400);
    expect(row.dataQualityTags).toContain('PROFIT_AUTO_CALCULATED');
  });

  it('tags ANOMALY_LOSS when costPrice > salesAmount', () => {
    const row = cleanRow(
      { Product: 'Lossmaker', Sales: '100', Cost: '5000', Qty: '1', Date: '2024-01-01', Region: 'Europe', Client: 'Corp', Cat: 'Hardware' },
      lookup,
      new Set()
    );
    expect(row.dataQualityTags).toContain('ANOMALY_LOSS');
    expect(row.profit).toBeLessThan(0);
  });
});

// ── duplicate detection ─────────────────────────────────────────────────────

describe('cleanRow — duplicate detection', () => {
  const lookup = makeLookup([
    ['Product', 'productName'],
    ['Sales',   'salesAmount'],
    ['Cost',    'costPrice'],
    ['Qty',     'quantity'],
    ['Date',    'date'],
    ['Region',  'region'],
    ['Client',  'customerName'],
    ['Cat',     'category'],
  ]);

  it('tags the second occurrence of an identical row as DUPLICATE_SUSPECTED', () => {
    const seen = new Set<string>();
    const rowData = { Product: 'Widget A', Sales: '500', Cost: '200', Qty: '2', Date: '2024-03-01', Region: 'Asia', Client: 'ACME', Cat: 'Software' };
    const first = cleanRow({ ...rowData }, lookup, seen);
    const second = cleanRow({ ...rowData }, lookup, seen);
    expect(first.dataQualityTags).not.toContain('DUPLICATE_SUSPECTED');
    expect(second.dataQualityTags).toContain('DUPLICATE_SUSPECTED');
  });
});

// ── category fuzzy remapping ────────────────────────────────────────────────

describe('cleanRow — category fuzzy match', () => {
  const lookup = makeLookup([
    ['Product', 'productName'],
    ['Sales',   'salesAmount'],
    ['Cost',    'costPrice'],
    ['Qty',     'quantity'],
    ['Date',    'date'],
    ['Region',  'region'],
    ['Client',  'customerName'],
    ['Cat',     'category'],
  ]);

  it('normalises "tech" to "Technology"', () => {
    const row = cleanRow(
      { Product: 'A', Sales: '100', Cost: '50', Qty: '1', Date: '2024-01-01', Region: 'Asia', Client: 'B', Cat: 'tech' },
      lookup,
      new Set()
    );
    expect(row.category).toBe('Technology');
  });

  it('normalises "FURNITURE" to "Furniture"', () => {
    const row = cleanRow(
      { Product: 'A', Sales: '100', Cost: '50', Qty: '1', Date: '2024-01-01', Region: 'Asia', Client: 'B', Cat: 'FURNITURE' },
      lookup,
      new Set()
    );
    expect(row.category).toBe('Furniture');
  });
});

// ── region fuzzy remapping ──────────────────────────────────────────────────

describe('cleanRow — region fuzzy match', () => {
  const lookup = makeLookup([
    ['Product', 'productName'],
    ['Sales',   'salesAmount'],
    ['Cost',    'costPrice'],
    ['Qty',     'quantity'],
    ['Date',    'date'],
    ['Region',  'region'],
    ['Client',  'customerName'],
    ['Cat',     'category'],
  ]);

  it('maps "NA" to "North America"', () => {
    const row = cleanRow(
      { Product: 'A', Sales: '100', Cost: '50', Qty: '1', Date: '2024-01-01', Region: 'NA', Client: 'B', Cat: 'Software' },
      lookup,
      new Set()
    );
    expect(row.region).toBe('North America');
  });

  it('maps "north_america" to "North America"', () => {
    const row = cleanRow(
      { Product: 'A', Sales: '100', Cost: '50', Qty: '1', Date: '2024-01-01', Region: 'north_america', Client: 'B', Cat: 'Software' },
      lookup,
      new Set()
    );
    expect(row.region).toBe('North America');
  });
});

// ── negative quantity ───────────────────────────────────────────────────────

describe('cleanRow — negative quantity', () => {
  const lookup = makeLookup([
    ['Product', 'productName'],
    ['Sales',   'salesAmount'],
    ['Cost',    'costPrice'],
    ['Qty',     'quantity'],
    ['Date',    'date'],
    ['Region',  'region'],
    ['Client',  'customerName'],
    ['Cat',     'category'],
  ]);

  it('keeps the row but tags NEGATIVE_QUANTITY', () => {
    const row = cleanRow(
      { Product: 'Return', Sales: '200', Cost: '100', Qty: '-3', Date: '2024-01-01', Region: 'Europe', Client: 'RetailCo', Cat: 'Furniture' },
      lookup,
      new Set()
    );
    expect(row.quantity).toBe(-3);
    expect(row.dataQualityTags).toContain('NEGATIVE_QUANTITY');
  });
});

// ── empty / missing row ─────────────────────────────────────────────────────

describe('cleanRow — empty row handling', () => {
  const lookup = makeLookup([
    ['Product', 'productName'],
    ['Sales',   'salesAmount'],
    ['Cost',    'costPrice'],
    ['Qty',     'quantity'],
    ['Date',    'date'],
    ['Region',  'region'],
    ['Client',  'customerName'],
    ['Cat',     'category'],
  ]);

  it('fills defaults for all-empty row without throwing', () => {
    const row = cleanRow({}, lookup, new Set());
    expect(row.productName).toBe('Unassigned Product');
    expect(row.salesAmount).toBe(0);
    expect(row.date).toBeNull();
    expect(row.dataQualityTags).toContain('PROFIT_AUTO_CALCULATED');
  });
});
