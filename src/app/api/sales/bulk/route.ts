import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateRequest, unauthorizedResponse } from "@/lib/middleware";
import { clearCache } from "@/lib/cache";

export async function POST(req: NextRequest) {
  const { authenticated } = authenticateRequest(req);
  if (!authenticated) return unauthorizedResponse();

  try {
    const body = await req.json();
    const data: any[] = Array.isArray(body) ? body : body.records ?? [];
    const replaceAll: boolean = body.replaceAll === true;

    if (!Array.isArray(data) || data.length === 0) {
      return NextResponse.json({ error: "No data rows provided" }, { status: 400 });
    }
    
    const salesToCreate: any[] = [];
    
    data.forEach((item: any, index) => {
      try {
        // 🔹 Fix Product Mapping: Handle null or undefined (Requirement #4)
        const productName = String(item.productName || item.Product || item.Item || "Standard SKU").trim();
        const category = String(item.category || item.Category || "General").trim();
        
        const salesAmount = parseFloat(String(rowValue(item, "salesAmount", 0)));
        const costPrice = parseFloat(String(rowValue(item, "costPrice", 0)));
        const quantity = parseInt(String(rowValue(item, "quantity", 1)));
        
        let rawDate = rowValue(item, "date", new Date());
        let finalDate = new Date(rawDate);
        if (isNaN(finalDate.getTime())) finalDate = new Date();

        // 🔹 Add Customer ID/Name Mapping (Requirement #3)
        const customerName = String(item.customerName || item.Customer || "Retail Client").trim();

        salesToCreate.push({
          productName: productName.slice(0, 100),
          category: category.slice(0, 50),
          quantity: isNaN(quantity) ? 1 : quantity,
          salesAmount: isNaN(salesAmount) ? 0 : salesAmount,
          costPrice: isNaN(costPrice) ? 0 : costPrice,
          profit: (isNaN(salesAmount) ? 0 : salesAmount) - (isNaN(costPrice) ? 0 : costPrice),
          date: finalDate,
          region: String(item.region || "Global").slice(0, 50),
          customerName: customerName,
        });
      } catch {
        // skip malformed rows silently
      }
    });

    if (salesToCreate.length === 0) {
      return NextResponse.json({ error: "No valid data detected in selected file" }, { status: 400 });
    }

    const uniqueCustomerNames = Array.from(new Set(salesToCreate.map(s => s.customerName)));

    const existingCustomers = await prisma.customer.findMany({
      where: { name: { in: uniqueCustomerNames } },
      select: { id: true, name: true }
    });

    const existingMap: Record<string, number> = {};
    existingCustomers.forEach(c => existingMap[c.name] = c.id);

    const missingNames = uniqueCustomerNames.filter(name => !existingMap[name]);

    if (missingNames.length > 0) {
      await prisma.customer.createMany({
        data: missingNames.map(name => ({
          name,
          email: `${name.toLowerCase().replace(/\s+/g, ".").replace(/[^\w.]/g, "")}.${Date.now()}@imported.com`,
          segment: "NEW",
        })),
      });

      const allCustomers = await prisma.customer.findMany({
        where: { name: { in: uniqueCustomerNames } },
        select: { id: true, name: true },
      });
      allCustomers.forEach(c => existingMap[c.name] = c.id);
    }

    salesToCreate.forEach(sale => {
      sale.customerId = existingMap[sale.customerName];
      delete sale.customerName;
    });

    const result = await prisma.$transaction(async tx => {
      if (replaceAll) {
        await tx.sale.deleteMany();
      }

      const chunkSize = 2000;
      let totalInserted = 0;
      for (let i = 0; i < salesToCreate.length; i += chunkSize) {
        const chunk = salesToCreate.slice(i, i + chunkSize);
        const { count } = await tx.sale.createMany({ data: chunk });
        totalInserted += count;
      }
      return { count: totalInserted };
    }, { maxWait: 30000, timeout: 120000 });

    clearCache();

    return NextResponse.json({ success: true, count: result.count });
    
  } catch (error: any) {
    console.error("CRITICAL: Bulk upload failed entirely:", error.message);
    return NextResponse.json({ 
      error: "Import failed. Payload integrity issue.",
      details: error.message 
    }, { status: 500 });
  }
}

// Utility to handle deep or missing keys
function rowValue(obj: any, key: string, fallback: any) {
  return obj[key] !== undefined && obj[key] !== null ? obj[key] : fallback;
}
