import { Router } from "express";
import { Role } from "@prisma/client";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { validate } from "../../middleware/validate";
import {
  createTransactionSchema,
  updateTransactionSchema,
  listTransactionsQuerySchema,
  transactionIdParamSchema,
} from "./transactions.validation";
import * as txController from "./transactions.controller";

export const transactionsRouter = Router();

transactionsRouter.use(authenticate as never);

/**
 * @openapi
 * /transactions:
 *   get:
 *     tags: [Transactions]
 *     summary: List transactions with filters and pagination (Viewer+)
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20, maximum: 100 }
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [INCOME, EXPENSE] }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: dateFrom
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: dateTo
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: sortBy
 *         schema: { type: string, enum: [date, amount, category, createdAt] }
 *       - in: query
 *         name: sortOrder
 *         schema: { type: string, enum: [asc, desc] }
 *       - in: query
 *         name: userId
 *         description: Admin only - filter by specific user
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Paginated list of transactions
 */
transactionsRouter.get(
  "/",
  validate({ query: listTransactionsQuerySchema }),
  txController.listTransactions as never
);

/**
 * @openapi
 * /transactions/{id}:
 *   get:
 *     tags: [Transactions]
 *     summary: Get a single transaction by ID (Viewer+)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Transaction data
 *       404:
 *         description: Transaction not found
 */
transactionsRouter.get(
  "/:id",
  validate({ params: transactionIdParamSchema }),
  txController.getTransaction as never
);

/**
 * @openapi
 * /transactions:
 *   post:
 *     tags: [Transactions]
 *     summary: Create a new transaction (Admin only)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount, type, category, date]
 *             properties:
 *               amount: { type: number, minimum: 0.01 }
 *               type: { type: string, enum: [INCOME, EXPENSE] }
 *               category: { type: string }
 *               date: { type: string, format: date, example: "2024-01-15" }
 *               notes: { type: string }
 *     responses:
 *       201:
 *         description: Transaction created
 */
transactionsRouter.post(
  "/",
  authorize(Role.ADMIN) as never,
  validate({ body: createTransactionSchema }),
  txController.createTransaction as never
);

/**
 * @openapi
 * /transactions/{id}:
 *   patch:
 *     tags: [Transactions]
 *     summary: Update a transaction (Admin only)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               amount: { type: number }
 *               type: { type: string, enum: [INCOME, EXPENSE] }
 *               category: { type: string }
 *               date: { type: string, format: date }
 *               notes: { type: string, nullable: true }
 *     responses:
 *       200:
 *         description: Updated transaction
 */
transactionsRouter.patch(
  "/:id",
  authorize(Role.ADMIN) as never,
  validate({ params: transactionIdParamSchema, body: updateTransactionSchema }),
  txController.updateTransaction as never
);

/**
 * @openapi
 * /transactions/{id}:
 *   delete:
 *     tags: [Transactions]
 *     summary: Soft delete a transaction (Admin only)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204:
 *         description: Transaction deleted
 */
transactionsRouter.delete(
  "/:id",
  authorize(Role.ADMIN) as never,
  validate({ params: transactionIdParamSchema }),
  txController.deleteTransaction as never
);
