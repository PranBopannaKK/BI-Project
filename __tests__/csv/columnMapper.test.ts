import { mapColumns, buildMappingLookup, normalizeHeader } from '../../src/lib/csv/columnMapper';

describe('normalizeHeader', () => {
  it('lower-cases and strips underscores', () => {
    expect(normalizeHeader('Product_Name')).toBe('productname');
  });

  it('strips hyphens and spaces', () => {
    expect(normalizeHeader('Sale Amount')).toBe('saleamount');
  });
});

describe('mapColumns — exact / alias matches', () => {
  it('maps "productName" with 100% confidence', () => {
    const [m] = mapColumns(['productName']);
    expect(m.mappedTo).toBe('productName');
    expect(m.confidence).toBe(100);
    expect(m.needsReview).toBe(false);
  });

  it('maps "sku" to productName', () => {
    const [m] = mapColumns(['sku']);
    expect(m.mappedTo).toBe('productName');
    expect(m.confidence).toBeGreaterThanOrEqual(70);
  });

  it('maps "revenue" to salesAmount', () => {
    const [m] = mapColumns(['revenue']);
    expect(m.mappedTo).toBe('salesAmount');
    expect(m.confidence).toBeGreaterThanOrEqual(70);
  });

  it('maps "unit_cost" to costPrice', () => {
    const [m] = mapColumns(['unit_cost']);
    expect(m.mappedTo).toBe('costPrice');
    expect(m.confidence).toBeGreaterThanOrEqual(70);
  });

  it('maps "qty" to quantity', () => {
    const [m] = mapColumns(['qty']);
    expect(m.mappedTo).toBe('quantity');
    expect(m.confidence).toBeGreaterThanOrEqual(70);
  });

  it('maps "territory" to region', () => {
    const [m] = mapColumns(['territory']);
    expect(m.mappedTo).toBe('region');
    expect(m.confidence).toBeGreaterThanOrEqual(60);
  });

  it('maps "client" to customerName', () => {
    const [m] = mapColumns(['client']);
    expect(m.mappedTo).toBe('customerName');
    expect(m.confidence).toBeGreaterThanOrEqual(70);
  });

  it('flags low-confidence matches with needsReview = true', () => {
    const [m] = mapColumns(['xyz_unknown_col']);
    expect(m.needsReview).toBe(true);
  });

  it('returns mappedTo = null for completely unrecognised header', () => {
    const [m] = mapColumns(['zzzzzzzzzzzzzzzz']);
    expect(m.mappedTo).toBeNull();
  });
});

describe('buildMappingLookup', () => {
  it('excludes columns with mappedTo = null', () => {
    const mappings = mapColumns(['productName', 'zzzzzzzz']);
    const lookup = buildMappingLookup(mappings);
    expect(lookup['productName']).toBe('productName');
    expect(lookup['zzzzzzzz']).toBeUndefined();
  });

  it('returns correct lookup for a standard header set', () => {
    const mappings = mapColumns(['productName', 'salesAmount', 'costPrice', 'quantity', 'date', 'region', 'customerName', 'category', 'profit']);
    const lookup = buildMappingLookup(mappings);
    expect(lookup['salesAmount']).toBe('salesAmount');
    expect(lookup['costPrice']).toBe('costPrice');
    expect(lookup['date']).toBe('date');
  });
});
