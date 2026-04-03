import { Prisma, TransactionType } from "@prisma/client";
import { prisma } from "../../config/database";

const transactionSelect = {
  id: true,
  userId: true,
  amount: true,
  type: true,
  category: true,
  date: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
} as const;

export interface FindAllParams {
  skip: number;
  take: number;
  userId?: string;
  type?: TransactionType;
  category?: string;
  dateFrom?: Date;
  dateTo?: Date;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

function buildWhere(params: FindAllParams): Prisma.TransactionWhereInput {
  return {
    deletedAt: null,
    ...(params.userId && { userId: params.userId }),
    ...(params.type && { type: params.type }),
    ...(params.category && {
      category: { contains: params.category, mode: "insensitive" },
    }),
    ...(params.search && {
      notes: { contains: params.search, mode: "insensitive" },
    }),
    ...((params.dateFrom || params.dateTo) && {
      date: {
        ...(params.dateFrom && { gte: params.dateFrom }),
        ...(params.dateTo && { lte: params.dateTo }),
      },
    }),
  };
}

export async function findAll(params: FindAllParams) {
  const where = buildWhere(params);
  const orderBy: Prisma.TransactionOrderByWithRelationInput = {
    [params.sortBy ?? "date"]: params.sortOrder ?? "desc",
  };

  const [transactions, total] = await prisma.$transaction([
    prisma.transaction.findMany({
      where,
      skip: params.skip,
      take: params.take,
      select: transactionSelect,
      orderBy,
    }),
    prisma.transaction.count({ where }),
  ]);

  return { transactions, total };
}

export async function findById(id: string) {
  return prisma.transaction.findFirst({
    where: { id, deletedAt: null },
    select: transactionSelect,
  });
}

export async function create(data: {
  userId: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: Date;
  notes?: string;
}) {
  return prisma.transaction.create({
    data,
    select: transactionSelect,
  });
}

export async function update(id: string, data: Prisma.TransactionUpdateInput) {
  return prisma.transaction.update({
    where: { id },
    data,
    select: transactionSelect,
  });
}

export async function softDelete(id: string) {
  return prisma.transaction.update({
    where: { id },
    data: { deletedAt: new Date() },
    select: { id: true },
  });
}
