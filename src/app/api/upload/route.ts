import { NextRequest, NextResponse } from 'next/server';
import Papa from 'papaparse';
import { authenticateRequest, unauthorizedResponse } from '@/lib/middleware';
import { mapColumns } from '@/lib/csv/columnMapper';
import { buildIngestionSummary } from '@/lib/csv/ingestionSummary';
import { storeSession } from '@/lib/csv/uploadSession';
import { RawRow } from '@/lib/csv/types';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

// ENHANCEMENT: Multi-sheet Excel support — add the `xlsx` (SheetJS) package
// and detect file extension before parsing. For .xlsx files, convert the first
// sheet to CSV using XLSX.utils.sheet_to_csv() then pipe into papaparse.

/**
 * POST /api/upload
 * Accepts multipart/form-data with a single "file" field (CSV, max 10 MB).
 * Runs column mapping and data cleaning; stores raw rows in a server-side
 * session so the confirm step can re-apply user-overridden mappings.
 *
 * Returns:
 *   { success: true, sessionId, summary: IngestionSummary, preview: CleanedRow[10] }
 */
export async function POST(req: NextRequest) {
  const { authenticated } = authenticateRequest(req);
  if (!authenticated) return unauthorizedResponse();

  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File exceeds the 10 MB limit' },
        { status: 413 }
      );
    }

    if (!file.name.toLowerCase().endsWith('.csv')) {
      return NextResponse.json(
        { error: 'Only CSV files are accepted' },
        { status: 415 }
      );
    }

    const text = await file.text();

    // Parse with papaparse — header:true gives us named fields
    const parsed = Papa.parse<RawRow>(text, {
      header: true,
      skipEmptyLines: true,
    });

    if (parsed.errors.length > 0 && parsed.data.length === 0) {
      return NextResponse.json(
        { error: 'CSV parse failed', details: parsed.errors[0].message },
        { status: 422 }
      );
    }

    const rawRows: RawRow[] = parsed.data;
    if (rawRows.length === 0) {
      return NextResponse.json({ error: 'CSV file is empty' }, { status: 422 });
    }

    const headers = parsed.meta.fields ?? Object.keys(rawRows[0]);
    const autoMappings = mapColumns(headers);

    // Build a quick preview using the auto-mappings (first 10 rows)
    const { buildMappingLookup } = await import('@/lib/csv/columnMapper');
    const { cleanRows } = await import('@/lib/csv/dataCleaner');

    const autoLookup = buildMappingLookup(autoMappings);
    const allCleanedRows = cleanRows(rawRows, autoLookup);
    const preview = allCleanedRows.slice(0, 10);

    const summary = buildIngestionSummary(allCleanedRows, autoMappings);

    // Store raw rows so the confirm route can re-apply user-overridden mappings
    const sessionId = storeSession({ rawRows, autoMappings });

    return NextResponse.json({
      success: true,
      sessionId,
      summary,
      preview,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[upload] error:', message);
    return NextResponse.json(
      { error: 'Upload processing failed', details: message },
      { status: 500 }
    );
  }
}
