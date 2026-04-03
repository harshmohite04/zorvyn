import { PrismaClient, Role, TransactionType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Create admin user
  const adminHash = await bcrypt.hash("Admin1234", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@zorvyn.com" },
    update: {},
    create: {
      email: "admin@zorvyn.com",
      passwordHash: adminHash,
      firstName: "Admin",
      lastName: "Zorvyn",
      role: Role.ADMIN,
      isActive: true,
    },
  });
  console.log(`Admin user: ${admin.email}`);

  // Create analyst user
  const analystHash = await bcrypt.hash("Analyst1234", 12);
  const analyst = await prisma.user.upsert({
    where: { email: "analyst@zorvyn.com" },
    update: {},
    create: {
      email: "analyst@zorvyn.com",
      passwordHash: analystHash,
      firstName: "Alice",
      lastName: "Analyst",
      role: Role.ANALYST,
      isActive: true,
    },
  });
  console.log(`Analyst user: ${analyst.email}`);

  // Create viewer user
  const viewerHash = await bcrypt.hash("Viewer1234", 12);
  const viewer = await prisma.user.upsert({
    where: { email: "viewer@zorvyn.com" },
    update: {},
    create: {
      email: "viewer@zorvyn.com",
      passwordHash: viewerHash,
      firstName: "Victor",
      lastName: "Viewer",
      role: Role.VIEWER,
      isActive: true,
    },
  });
  console.log(`Viewer user: ${viewer.email}`);

  // Seed transactions for admin
  const transactions = [
    { amount: 8500, type: TransactionType.INCOME, category: "Salary", date: new Date("2024-01-31"), notes: "January salary" },
    { amount: 8500, type: TransactionType.INCOME, category: "Salary", date: new Date("2024-02-29"), notes: "February salary" },
    { amount: 8500, type: TransactionType.INCOME, category: "Salary", date: new Date("2024-03-31"), notes: "March salary" },
    { amount: 1200, type: TransactionType.INCOME, category: "Freelance", date: new Date("2024-01-15"), notes: "Logo design project" },
    { amount: 500, type: TransactionType.INCOME, category: "Freelance", date: new Date("2024-03-10"), notes: "Consulting session" },
    { amount: 1500, type: TransactionType.EXPENSE, category: "Rent", date: new Date("2024-01-05"), notes: "Monthly rent" },
    { amount: 1500, type: TransactionType.EXPENSE, category: "Rent", date: new Date("2024-02-05"), notes: "Monthly rent" },
    { amount: 1500, type: TransactionType.EXPENSE, category: "Rent", date: new Date("2024-03-05"), notes: "Monthly rent" },
    { amount: 320, type: TransactionType.EXPENSE, category: "Groceries", date: new Date("2024-01-20"), notes: "Weekly groceries" },
    { amount: 290, type: TransactionType.EXPENSE, category: "Groceries", date: new Date("2024-02-18"), notes: "Weekly groceries" },
    { amount: 310, type: TransactionType.EXPENSE, category: "Groceries", date: new Date("2024-03-22"), notes: "Weekly groceries" },
    { amount: 80, type: TransactionType.EXPENSE, category: "Utilities", date: new Date("2024-01-28"), notes: "Electricity bill" },
    { amount: 95, type: TransactionType.EXPENSE, category: "Utilities", date: new Date("2024-02-27"), notes: "Gas bill" },
    { amount: 120, type: TransactionType.EXPENSE, category: "Transport", date: new Date("2024-01-10"), notes: "Monthly transit pass" },
    { amount: 120, type: TransactionType.EXPENSE, category: "Transport", date: new Date("2024-02-10"), notes: "Monthly transit pass" },
    { amount: 250, type: TransactionType.EXPENSE, category: "Dining", date: new Date("2024-01-25"), notes: "Restaurant meals" },
    { amount: 180, type: TransactionType.EXPENSE, category: "Dining", date: new Date("2024-02-14"), notes: "Valentine's dinner" },
    { amount: 400, type: TransactionType.EXPENSE, category: "Entertainment", date: new Date("2024-02-20"), notes: "Concert tickets" },
    { amount: 200, type: TransactionType.INCOME, category: "Investment", date: new Date("2024-03-15"), notes: "Dividend payment" },
  ];

  for (const tx of transactions) {
    await prisma.transaction.create({
      data: { userId: admin.id, ...tx },
    });
  }
  console.log(`Created ${transactions.length} sample transactions`);

  console.log("\nSeed complete! Default accounts:");
  console.log("  Admin:   admin@zorvyn.com / Admin1234");
  console.log("  Analyst: analyst@zorvyn.com / Analyst1234");
  console.log("  Viewer:  viewer@zorvyn.com / Viewer1234");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
