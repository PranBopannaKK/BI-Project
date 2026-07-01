const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  // Clear Existing
  await prisma.sale.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.user.deleteMany();

  // Roles: ADMIN, ANALYST, VIEWER
  const hashedAdminPassword = await bcrypt.hash("admin123", 12);
  const analystPassword = await bcrypt.hash("analyst123", 12);
  const viewerPassword = await bcrypt.hash("viewer123", 12);

  const admin = await prisma.user.create({
    data: { email: "admin@example.com", password: hashedAdminPassword, name: "BI Administrator", role: "ADMIN" }
  });

  const analyst = await prisma.user.create({
    data: { email: "analyst@example.com", password: analystPassword, name: "Senior Data Analyst", role: "ANALYST" }
  });

  const viewer = await prisma.user.create({
    data: { email: "viewer@example.com", password: viewerPassword, name: "Guest Viewer", role: "VIEWER" }
  });

  console.log("BI Users Seeded.");

  // Seed Customers
  const customers = [
    { name: "John Doe Corp", email: "corp@johndoe.com", segment: "HIGH" },
    { name: "Global Retail Inc", email: "retail@global.com", segment: "MEDIUM" },
    { name: "Local Boutique", email: "boutique@local.com", segment: "LOW" }
  ];

  for (const c of customers) {
    await prisma.customer.create({ data: c });
  }

  // Seed Sales with Trend (Positive slope)
  const allCustomers = await prisma.customer.findMany();
  const sales = [];
  const categories = ["Technology", "Furniture", "Office Supplies"];
  const regions = ["North America", "Europe", "Asia", "South America"];

  for (let i = 0; i < 40; i++) {
    const date = new Date(2024, 0, 1 + i * 7); // Every week in 2024
    const amount = 500 + i * 20 + Math.random() * 200; // Trending up
    const cost = amount * (0.5 + Math.random() * 0.3);
    
    sales.push({
      productName: `Enterprise Solution ${i}`,
      category: categories[Math.floor(Math.random() * 3)],
      quantity: Math.floor(Math.random() * 10) + 1,
      salesAmount: amount,
      costPrice: cost,
      profit: amount - cost,
      date,
      region: regions[Math.floor(Math.random() * 4)],
      customerId: allCustomers[Math.floor(Math.random() * 3)].id
    });
  }

  // Add an anomaly (Sudden drop)
  sales.push({
      productName: "Critical Fault Item",
      category: "Technology",
      quantity: 50,
      salesAmount: 100,
      costPrice: 5000, // Massive loss
      profit: -4900,
      date: new Date(),
      region: "Global",
      customerId: allCustomers[0].id
  });

  await prisma.sale.createMany({ data: sales });
  console.log("Sales data with Trend & Anomaly seeded.");
}

main().catch(console.error).finally(() => prisma.$disconnect());
