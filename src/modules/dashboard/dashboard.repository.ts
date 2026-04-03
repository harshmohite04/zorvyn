import { Prisma } from "@prisma/client";
import { prisma } from "../../config/database";

export interface DashboardFilter {
  userId: string;
  dateFrom?: Date;
  dateTo?: Date;
}

function buildDateFilter(filter: DashboardFilter): Prisma.TransactionWhereInput {
  return {
    userId: filter.userId,
    deletedAt: null,
    ...((filter.dateFrom || filter.dateTo) && {
      date: {
        ...(filter.dateFrom && { gte: filter.dateFrom }),
        ...(filter.dateTo && { lte: filter.dateTo }),
      },
    }),
  };
}

export async function getSummary(filter: DashboardFilter) {
  const where = buildDateFilter(filter);

  const [income, expense, count] = await prisma.$transaction([
    prisma.transaction.aggregate({
      where: { ...where, type: "INCOME" },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.transaction.aggregate({
      where: { ...where, type: "EXPENSE" },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.transaction.count({ where }),
  ]);

  const totalIncome = Number(income._sum.amount ?? 0);
  const totalExpenses = Number(expense._sum.amount ?? 0);

  return {
    totalIncome,
    totalExpenses,
    netBalance: totalIncome - totalExpenses,
    transactionCount: count,
    incomeCount: income._count,
    expenseCount: expense._count,
  };
}

export async function getCategoryTotals(filter: DashboardFilter) {
  const where = buildDateFilter(filter);

  const rows = await prisma.transaction.groupBy({
    by: ["category", "type"],
    where,
    _sum: { amount: true },
    _count: true,
    orderBy: { _sum: { amount: "desc" } },
  });

  // Merge income and expense per category
  const categoryMap = new Map<
    string,
    { category: string; income: number; expense: number; net: number; count: number }
  >();

  for (const row of rows) {
    if (!categoryMap.has(row.category)) {
      categoryMap.set(row.category, {
        category: row.category,
        income: 0,
        expense: 0,
        net: 0,
        count: 0,
      });
    }
    const entry = categoryMap.get(row.category)!;
    const amount = Number(row._sum.amount ?? 0);
    if (row.type === "INCOME") {
      entry.income += amount;
    } else {
      entry.expense += amount;
    }
    entry.net = entry.income - entry.expense;
    entry.count += row._count;
  }

  return Array.from(categoryMap.values()).sort((a, b) =>
    Math.abs(b.income + b.expense) - Math.abs(a.income + a.expense)
  );
}

interface TrendRow {
  period: string;
  income: string;
  expense: string;
}

export async function getMonthlyTrends(filter: DashboardFilter) {
  const userId = filter.userId;
  const conditions: string[] = [`t."user_id" = '${userId}'`, `t."deleted_at" IS NULL`];
  if (filter.dateFrom) {
    conditions.push(`t."date" >= '${filter.dateFrom.toISOString().slice(0, 10)}'`);
  }
  if (filter.dateTo) {
    conditions.push(`t."date" <= '${filter.dateTo.toISOString().slice(0, 10)}'`);
  }

  const whereClause = conditions.join(" AND ");

  const rows = await prisma.$queryRaw<TrendRow[]>`
    SELECT
      TO_CHAR(DATE_TRUNC('month', t.date), 'YYYY-MM') AS period,
      COALESCE(SUM(CASE WHEN t.type = 'INCOME' THEN t.amount ELSE 0 END), 0)::text AS income,
      COALESCE(SUM(CASE WHEN t.type = 'EXPENSE' THEN t.amount ELSE 0 END), 0)::text AS expense
    FROM transactions t
    WHERE ${Prisma.raw(whereClause)}
    GROUP BY DATE_TRUNC('month', t.date)
    ORDER BY DATE_TRUNC('month', t.date) ASC
  `;

  return rows.map((r) => ({
    period: r.period,
    income: Number(r.income),
    expense: Number(r.expense),
    net: Number(r.income) - Number(r.expense),
  }));
}

export async function getWeeklyTrends(filter: DashboardFilter) {
  const userId = filter.userId;
  const conditions: string[] = [`t."user_id" = '${userId}'`, `t."deleted_at" IS NULL`];
  if (filter.dateFrom) {
    conditions.push(`t."date" >= '${filter.dateFrom.toISOString().slice(0, 10)}'`);
  }
  if (filter.dateTo) {
    conditions.push(`t."date" <= '${filter.dateTo.toISOString().slice(0, 10)}'`);
  }

  const whereClause = conditions.join(" AND ");

  const rows = await prisma.$queryRaw<TrendRow[]>`
    SELECT
      TO_CHAR(DATE_TRUNC('week', t.date), 'YYYY-MM-DD') AS period,
      COALESCE(SUM(CASE WHEN t.type = 'INCOME' THEN t.amount ELSE 0 END), 0)::text AS income,
      COALESCE(SUM(CASE WHEN t.type = 'EXPENSE' THEN t.amount ELSE 0 END), 0)::text AS expense
    FROM transactions t
    WHERE ${Prisma.raw(whereClause)}
    GROUP BY DATE_TRUNC('week', t.date)
    ORDER BY DATE_TRUNC('week', t.date) ASC
  `;

  return rows.map((r) => ({
    weekStart: r.period,
    income: Number(r.income),
    expense: Number(r.expense),
    net: Number(r.income) - Number(r.expense),
  }));
}

export async function getRecentActivity(userId: string, limit = 10) {
  return prisma.transaction.findMany({
    where: { userId, deletedAt: null },
    orderBy: { date: "desc" },
    take: limit,
    select: {
      id: true,
      amount: true,
      type: true,
      category: true,
      date: true,
      notes: true,
      createdAt: true,
    },
  });
}
