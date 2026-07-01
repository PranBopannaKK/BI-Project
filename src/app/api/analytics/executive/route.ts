import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { forecastNextPeriod, detectAnomalies } from "@/lib/analytics";
import { authenticateRequest, unauthorizedResponse } from "@/lib/middleware";
import { getCachedData } from "@/lib/cache";

export async function GET(req: NextRequest) {
  const startTime = performance.now();
  const { searchParams } = new URL(req.url);
  const useCache = searchParams.get("cache") !== "false";

  const { authenticated } = authenticateRequest(req);
  if (!authenticated) return unauthorizedResponse();

  const fetchAnalytics = async () => {
    const stats = await prisma.sale.aggregate({
      _sum: { salesAmount: true, costPrice: true },
      _count: { id: true }
    });

    const totalRev = stats._sum.salesAmount || 0;
    const totalCost = stats._sum.costPrice || 0;
    const totalProf = totalRev - totalCost;
    const margin = totalRev > 0 ? (totalProf / totalRev) * 100 : 0;

    // Aggregate monthly totals at the DB level — avoid fetching all rows into JS
    const rawMonthly = await prisma.$queryRaw<Array<{ month: string; sales: number }>>`
      SELECT strftime('%Y-%m', date) as month, CAST(SUM(sales_amount) AS REAL) as sales
      FROM sales
      GROUP BY strftime('%Y-%m', date)
      ORDER BY month ASC
    `;

    const trend = rawMonthly.map(r => ({ month: r.month, sales: Number(r.sales) }));

    const salesForForecast = trend.map((t, i) => ({
      id: i, productName: "", category: "", costPrice: 0, profit: 0, region: "", quantity: 0,
      salesAmount: t.sales,
      date: t.month,
    }));

    const forecast = forecastNextPeriod(salesForForecast);
    const anomalies = detectAnomalies(salesForForecast, 2.5);

    return {
      kpis: { totalRev, totalProf, margin, recordCount: stats._count.id },
      forecast,
      anomalies: { list: anomalies.anomalies.slice(0, 5) },
      trend: trend.slice(-12),
    };
  };

  try {
    const result = useCache
      ? await getCachedData("EXECUTIVE_DASHBOARD", fetchAnalytics)
      : await fetchAnalytics();

    const endTime = performance.now();

    return NextResponse.json({
      ...result,
      observability: {
        latencyMs: (endTime - startTime).toFixed(2),
        cached: useCache,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: "Aggregation Failure", details: error.message }, { status: 500 });
  }
}
