import { CleanedRow, ColumnMapping, IngestionSummary } from './types';

// ENHANCEMENT: Data versioning — hash the raw CSV bytes (e.g. SHA-256) and
// store the hash in a separate DB table. On each upload, check for a matching
// hash and warn the user they may be re-uploading an already-imported file.

/**
 * Build an IngestionSummary from the array of cleaned rows and the column mapping report.
 *
 * @param cleanedRows        - Output of cleanRows()
 * @param columnMappings     - Auto-detected (or user-confirmed) ColumnMapping array
 * @returns A fully populated IngestionSummary object
 */
export function buildIngestionSummary(
  cleanedRows: CleanedRow[],
  columnMappings: ColumnMapping[]
): IngestionSummary {
  let anomalyRows = 0;
  let duplicateSuspected = 0;
  let dateInvalidRows = 0;
  let profitAutoCalculated = false;

  const categoryRemapped: { original: string; mapped: string }[] = [];
  const regionRemapped: { original: string; mapped: string }[] = [];
  const seenCategoryRemaps = new Set<string>();
  const seenRegionRemaps = new Set<string>();

  for (const row of cleanedRows) {
    if (row.dataQualityTags.includes('ANOMALY_LOSS')) anomalyRows++;
    if (row.dataQualityTags.includes('DUPLICATE_SUSPECTED')) duplicateSuspected++;
    if (row.dataQualityTags.includes('DATE_INVALID')) dateInvalidRows++;
    if (row.dataQualityTags.includes('PROFIT_AUTO_CALCULATED')) profitAutoCalculated = true;

    if (row.dataQualityTags.includes('CATEGORY_REMAPPED')) {
      const key = row.category;
      if (!seenCategoryRemaps.has(key)) {
        seenCategoryRemaps.add(key);
        categoryRemapped.push({ original: '(raw)', mapped: row.category });
      }
    }

    if (row.dataQualityTags.includes('REGION_REMAPPED')) {
      const key = row.region;
      if (!seenRegionRemaps.has(key)) {
        seenRegionRemaps.add(key);
        regionRemapped.push({ original: '(raw)', mapped: row.region });
      }
    }
  }

  const unmappedColumns = columnMappings
    .filter((m) => m.mappedTo === null)
    .map((m) => m.detectedHeader);

  const cleanRows = cleanedRows.filter(
    (r) =>
      r.dataQualityTags.length === 0 ||
      (r.dataQualityTags.length === 1 && r.dataQualityTags[0] === 'PROFIT_AUTO_CALCULATED')
  ).length;

  return {
    totalRows: cleanedRows.length,
    cleanRows,
    anomalyRows,
    duplicateSuspected,
    dateInvalidRows,
    columnMappingReport: columnMappings,
    unmappedColumns,
    profitAutoCalculated,
    categoryRemapped,
    regionRemapped,
  };
}
