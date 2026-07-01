import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateRequest, unauthorizedResponse } from "@/lib/middleware";

export async function GET(req: NextRequest) {
  const { authenticated } = authenticateRequest(req);
  if (!authenticated) return unauthorizedResponse();

  try {
    const customers = await prisma.customer.findMany({
      include: {
        _count: {
          select: { sales: true },
        },
        sales: {
          select: { salesAmount: true, date: true }
        }
      }
    });

    // Auto-calculate segments on fetch (BI on the fly)
    const processed = customers.map(c => {
      const totalRev = c.sales.reduce((a, b) => a + b.salesAmount, 0);
      let segment = "LOW VALUE";
      if (totalRev > 10000) segment = "PLATINUM";
      else if (totalRev > 5000) segment = "GOLD";
      else if (totalRev > 1000) segment = "SILVER";

      return {
        id: c.id,
        name: c.name,
        email: c.email,
        totalSpent: totalRev,
        frequency: c._count.sales,
        segment,
        lastActive: c.lastPurchase
      };
    });

    return NextResponse.json(processed);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch customer insights" }, { status: 500 });
  }
}
