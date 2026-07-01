import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest, unauthorizedResponse } from '@/lib/middleware';
import { prisma } from '@/lib/prisma';
import { clearCache } from '@/lib/cache';
import { buildMappingLookup } from '@/lib/csv/columnMapper';
import { cleanRows } from '@/lib/csv/dataCleaner';
import { getSession, deleteSession } from '@/lib/csv/uploadSession';
import { ColumnMapping } from '@/lib/csv/types';

// ENHANCEMENT: Data versioning — before bulk-inserting, compute a SHA-256
// hash of the serialised rows and store it in a separate `ImportLog` table.
// On subsequent uploads, detect hash collisions and warn about re-imports.

/**
 * POST /api/upload/confirm
 * Body: { sessionId: string, confirmedMappings: ColumnMapping[] }
 *
 * Re-applies the (possibly user-edited) column mappings to the raw rows
 * stored in the session, then bulk-inserts into the Sale table.
 * Skips duplicate rows (skipDuplicates: true) and invalidates the cache.
 *
 * Returns:
 *   { inserted: number, skipped: number, anomalies: number }
 */
export async function POST(req: NextRequest) {
  const { authenticated } = authenticateRequest(req);
  if (!authenticated) return unauthorizedResponse();

  try {
    const body = await req.json() as {
      sessionId: string;
      confirmedMappings: ColumnMapping[];
      replaceAll?: boolean;
    };

    const { sessionId, confirmedMappings, replaceAll = false } = body;

    if (!sessionId || !Array.isArray(confirmedMappings)) {
      return NextResponse.json(
        { error: 'sessionId and confirmedMappings are required' },
        { status: 400 }
      );
    }

    const session = getSession(sessionId);
    if (!session) {
      return NextResponse.json(
        { error: 'Upload session expired or not found. Please re-upload the file.' },
        { status: 410 }
      );
    }

    // Re-apply confirmed (possibly overridden) mappings to raw rows
    const lookup = buildMappingLookup(confirmedMappings);
    const cleanedRows = cleanRows(session.rawRows, lookup);

    // Build sale records, creating customers as needed (mirrors /api/sales/bulk logic)
    const salesToCreate: {
      productName: string;
      category: string;
      quantity: number;
      salesAmount: number;
      costPrice: number;
      profit: number;
      date: Date;
      region: string;
      customerName?: string;
      customerId?: number;
    }[] = [];

    let anomalies = 0;

    for (const row of cleanedRows) {
      if (row.dataQualityTags.includes('ANOMALY_LOSS')) anomalies++;

      salesToCreate.push({
        productName: row.productName.slice(0, 100),
        category: row.category.slice(0, 50),
        quantity: row.quantity,
        salesAmount: row.salesAmount,
        costPrice: row.costPrice,
        profit: row.profit,
        date: row.date ? new Date(row.date) : new Date(),
        region: row.region.slice(0, 50),
        customerName: row.customerName,
      });
    }

    // Resolve / create customers
    const uniqueNames = Array.from(new Set(salesToCreate.map((s) => s.customerName!)));

    const existing = await prisma.customer.findMany({
      where: { name: { in: uniqueNames } },
      select: { id: true, name: true },
    });

    const nameToId: Record<string, number> = {};
    existing.forEach((c) => (nameToId[c.name] = c.id));

    const missing = uniqueNames.filter((n) => !nameToId[n]);
    if (missing.length > 0) {
      await prisma.customer.createMany({
        data: missing.map((name) => ({
          name,
          email: `${name
            .toLowerCase()
            .replace(/\s+/g, '.')
            .replace(/[^\w.]/g, '')}.${Date.now()}@imported.com`,
          segment: 'NEW',
        })),
        skipDuplicates: true,
      });

      const refreshed = await prisma.customer.findMany({
        where: { name: { in: uniqueNames } },
        select: { id: true, name: true },
      });
      refreshed.forEach((c) => (nameToId[c.name] = c.id));
    }

    // Attach customerId and remove customerName (not in Sale schema)
    const finalSales = salesToCreate.map(({ customerName, ...sale }) => ({
      ...sale,
      customerId: nameToId[customerName!],
    }));

    const result = await prisma.$transaction(
      async (tx) => {
        if (replaceAll) await tx.sale.deleteMany();

        let totalInserted = 0;
        const chunkSize = 2000;
        for (let i = 0; i < finalSales.length; i += chunkSize) {
          const { count } = await tx.sale.createMany({
            data: finalSales.slice(i, i + chunkSize),
            skipDuplicates: true,
          });
          totalInserted += count;
        }
        return { count: totalInserted };
      },
      { maxWait: 30000, timeout: 120000 }
    );

    const skipped = cleanedRows.length - result.count;
    deleteSession(sessionId);
    clearCache();

    return NextResponse.json({
      success: true,
      inserted: result.count,
      skipped,
      anomalies,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[upload/confirm] error:', message);
    return NextResponse.json(
      { error: 'Confirm import failed', details: message },
      { status: 500 }
    );
  }
}
