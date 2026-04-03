import { Role } from "@prisma/client";
import * as txRepo from "./transactions.repository";
import { NotFoundError, ForbiddenError } from "../../common/errors";
import { AuthUser } from "../../common/types";
import { parsePagination, buildPaginationMeta } from "../../common/pagination";
import {
  CreateTransactionDto,
  UpdateTransactionDto,
  ListTransactionsQuery,
} from "./transactions.validation";

export async function findAll(query: ListTransactionsQuery, requestingUser: AuthUser) {
  const { page, limit, skip } = parsePagination(query as Record<string, unknown>);

  // Only admins can query other users' transactions
  const effectiveUserId =
    requestingUser.role === Role.ADMIN && query.userId
      ? query.userId
      : requestingUser.id;

  const { transactions, total } = await txRepo.findAll({
    skip,
    take: limit,
    userId: effectiveUserId,
    type: query.type,
    category: query.category,
    dateFrom: query.dateFrom ? new Date(query.dateFrom) : undefined,
    dateTo: query.dateTo ? new Date(query.dateTo) : undefined,
    search: query.search,
    sortBy: query.sortBy,
    sortOrder: query.sortOrder,
  });

  const meta = buildPaginationMeta(page, limit, total);
  return { transactions, meta };
}

export async function findById(id: string, requestingUser: AuthUser) {
  const tx = await txRepo.findById(id);
  if (!tx) throw new NotFoundError("Transaction");

  if (requestingUser.role !== Role.ADMIN && tx.userId !== requestingUser.id) {
    throw new ForbiddenError("You do not have access to this transaction");
  }

  return tx;
}

export async function create(dto: CreateTransactionDto, requestingUser: AuthUser) {
  return txRepo.create({
    userId: requestingUser.id,
    amount: dto.amount,
    type: dto.type,
    category: dto.category,
    date: new Date(dto.date),
    notes: dto.notes,
  });
}

export async function update(
  id: string,
  dto: UpdateTransactionDto,
  requestingUser: AuthUser
) {
  const tx = await txRepo.findById(id);
  if (!tx) throw new NotFoundError("Transaction");

  if (requestingUser.role !== Role.ADMIN && tx.userId !== requestingUser.id) {
    throw new ForbiddenError("You do not have access to this transaction");
  }

  const updateData: Record<string, unknown> = {};
  if (dto.amount !== undefined) updateData.amount = dto.amount;
  if (dto.type !== undefined) updateData.type = dto.type;
  if (dto.category !== undefined) updateData.category = dto.category;
  if (dto.date !== undefined) updateData.date = new Date(dto.date);
  if (dto.notes !== undefined) updateData.notes = dto.notes;

  return txRepo.update(id, updateData);
}

export async function softDelete(id: string, requestingUser: AuthUser) {
  const tx = await txRepo.findById(id);
  if (!tx) throw new NotFoundError("Transaction");

  if (requestingUser.role !== Role.ADMIN && tx.userId !== requestingUser.id) {
    throw new ForbiddenError("You do not have access to this transaction");
  }

  return txRepo.softDelete(id);
}
