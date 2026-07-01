import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { authenticateRequest, unauthorizedResponse } from "@/lib/middleware";

export async function GET(req: NextRequest) {
  const { authenticated } = authenticateRequest(req);
  if (!authenticated) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const category = searchParams.get("category");
    const region = searchParams.get("region");

    const where: Prisma.SaleWhereInput = {};

    if (startDate || endDate) {
      where.date = {};
      if (startDate) (where.date as Prisma.DateTimeFilter).gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        (where.date as Prisma.DateTimeFilter).lte = end;
      }
    }

    if (category) where.category = category;
    if (region) where.region = region;

    const sales = await prisma.sale.findMany({
      where,
      orderBy: { date: "desc" },
    });

    return NextResponse.json(sales);
  } catch (error) {
    console.error("Fetch sales error:", error);
    return NextResponse.json(
      { error: "Failed to fetch sales data" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const { authenticated } = authenticateRequest(req);
  if (!authenticated) return unauthorizedResponse();

  try {
    const body = await req.json();
    const {
      productName,
      category,
      quantity,
      salesAmount,
      costPrice,
      date,
      region,
    } = body;

    const profit = Number(salesAmount) - Number(costPrice);

    const sale = await prisma.sale.create({
      data: {
        productName,
        category,
        quantity: parseInt(quantity),
        salesAmount: parseFloat(salesAmount),
        costPrice: parseFloat(costPrice),
        profit,
        date: new Date(date),
        region,
      },
    });

    return NextResponse.json(sale, { status: 201 });
  } catch (error) {
    console.error("Create sale error:", error);
    return NextResponse.json(
      { error: "Failed to create sale" },
      { status: 500 }
    );
  }
}
