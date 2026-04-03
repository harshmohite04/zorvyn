import { z } from "zod";
import { TransactionType } from "@prisma/client";

export const createTransactionSchema = z.object({
  amount: z.coerce
    .number()
    .positive("Amount must be positive")
    .multipleOf(0.01, "Amount can have at most 2 decimal places"),
  type: z.nativeEnum(TransactionType),
  category: z.string().min(1, "Category is required").max(100),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD format"),
  notes: z.string().max(500).optional(),
});

export const updateTransactionSchema = z.object({
  amount: z.coerce.number().positive().multipleOf(0.01).optional(),
  type: z.nativeEnum(TransactionType).optional(),
  category: z.string().min(1).max(100).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  notes: z.string().max(500).nullable().optional(),
});

export const listTransactionsQuerySchema = z.object({
  page: z.coerce.number().min(1).optional(),
  limit: z.coerce.number().min(1).max(100).optional(),
  type: z.nativeEnum(TransactionType).optional(),
  category: z.string().optional(),
  dateFrom: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  dateTo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  search: z.string().optional(),
  sortBy: z.enum(["date", "amount", "category", "createdAt"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
  userId: z.string().uuid().optional(),
});

export const transactionIdParamSchema = z.object({
  id: z.string().uuid("Invalid transaction ID"),
});

export type CreateTransactionDto = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionDto = z.infer<typeof updateTransactionSchema>;
export type ListTransactionsQuery = z.infer<typeof listTransactionsQuerySchema>;
