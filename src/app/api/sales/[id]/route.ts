import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateRequest, unauthorizedResponse } from "@/lib/middleware";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const { authenticated } = authenticateRequest(req);
  if (!authenticated) return unauthorizedResponse();

  try {
    const id = parseInt(params.id);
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

    const sale = await prisma.sale.update({
      where: { id },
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

    return NextResponse.json(sale);
  } catch (error) {
    console.error("Update sale error:", error);
    return NextResponse.json(
      { error: "Failed to update sale" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { authenticated } = authenticateRequest(req);
  if (!authenticated) return unauthorizedResponse();

  try {
    const id = parseInt(params.id);
    await prisma.sale.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete sale error:", error);
    return NextResponse.json(
      { error: "Failed to delete sale" },
      { status: 500 }
    );
  }
}
