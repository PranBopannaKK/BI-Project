import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log("--- 🕵️ ELITE BI DATABASE AUDIT ---")
  
  const count = await prisma.sale.count()
  console.log(`Total Sales Records: ${count}`)
  
  if (count > 0) {
    const samples = await prisma.sale.findMany({
      take: 5,
      orderBy: { id: 'desc' }
    })
    
    console.log("Sample Records (Last 5):")
    samples.forEach((s, i) => {
      console.log(`Row ${i+1}: Product=${s.productName}, Sales=${s.salesAmount}, Cost=${s.costPrice}, Profit=${s.profit}, Date=${s.date.toISOString()}`)
    })
    
    const zeroCost = await prisma.sale.count({ where: { costPrice: 0 } })
    console.log(`Records with 0 Cost Price: ${zeroCost} (${((zeroCost/count)*100).toFixed(1)}%)`)
    
    const mismatchProfit = await prisma.sale.findMany({
      take: 5,
      where: {
        NOT: {
          profit: {
            equals: 12345 // dummy to just filter manually
          }
        }
      }
    })
    
    let badProfitCount = 0;
    const allSales = await prisma.sale.findMany({ take: 1000 });
    allSales.forEach(s => {
      const expectedProfit = s.salesAmount - s.costPrice;
      if (Math.abs(s.profit - expectedProfit) > 0.01) {
        badProfitCount++;
      }
    });
    console.log(`Profit Mismatches (in first 1000): ${badProfitCount}`)
  }
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect())
