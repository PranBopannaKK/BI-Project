/** Canonical field names expected by the Prisma Sale model */
export type CanonicalField =
  | 'productName'
  | 'category'
  | 'quantity'
  | 'salesAmount'
  | 'costPrice'
  | 'profit'
  | 'date'
  | 'region'
  | 'customerName';

/** Tags attached to a row after cleaning to describe its data quality */
export type DataQualityTag =
  | 'ANOMALY_LOSS'           // costPrice > salesAmount
  | 'DUPLICATE_SUSPECTED'    // same productName+customerName+date+salesAmount seen before
  | 'DATE_INVALID'           // date could not be parsed
  | 'NEGATIVE_QUANTITY'      // quantity < 0
  | 'PROFIT_AUTO_CALCULATED' // profit column was missing or all-zero, auto-derived
  | 'CATEGORY_REMAPPED'      // raw category fuzzy-matched to a canonical value
  | 'REGION_REMAPPED';       // raw region fuzzy-matched to a canonical value

/** Result of mapping one CSV header to a canonical field */
export interface ColumnMapping {
  /** Original header string from the uploaded CSV */
  detectedHeader: string;
  /** Best-matching canonical field, or null if confidence too low */
  mappedTo: CanonicalField | null;
  /** 0–100 match confidence */
  confidence: number;
  /** true when confidence < 70 — should be shown for manual review */
  needsReview: boolean;
}

/** A fully cleaned, normalized row ready for DB insertion */
export interface CleanedRow {
  productName: string;
  category: string;
  quantity: number;
  salesAmount: number;
  costPrice: number;
  profit: number;
  /** ISO date string YYYY-MM-DD, or null if unparseable */
  date: string | null;
  region: string;
  customerName: string;
  dataQualityTags: DataQualityTag[];
}

/** Aggregated report produced after processing all rows */
export interface IngestionSummary {
  totalRows: number;
  cleanRows: number;
  anomalyRows: number;
  duplicateSuspected: number;
  dateInvalidRows: number;
  columnMappingReport: ColumnMapping[];
  /** Headers that could not be mapped to any canonical field */
  unmappedColumns: string[];
  profitAutoCalculated: boolean;
  categoryRemapped: { original: string; mapped: string }[];
  regionRemapped: { original: string; mapped: string }[];
}

/** Raw row from papaparse before any cleaning — string values only */
export type RawRow = Record<string, string>;

/** Payload stored server-side between upload and confirm steps */
export interface UploadSession {
  rawRows: RawRow[];
  autoMappings: ColumnMapping[];
  expiresAt: number;
}
