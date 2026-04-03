import { Router } from "express";
import { Role } from "@prisma/client";
import { z } from "zod";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { validate } from "../../middleware/validate";
import * as dashController from "./dashboard.controller";

export const dashboardRouter = Router();

dashboardRouter.use(authenticate as never);
dashboardRouter.use(authorize(Role.ANALYST, Role.ADMIN) as never);

const dashboardQuerySchema = z.object({
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  userId: z.string().uuid().optional(),
});

const recentActivityQuerySchema = dashboardQuerySchema.extend({
  limit: z.coerce.number().min(1).max(50).optional(),
});

/**
 * @openapi
 * /dashboard/summary:
 *   get:
 *     tags: [Dashboard]
 *     summary: Get financial summary - total income, expenses, net balance (Analyst+)
 *     parameters:
 *       - in: query
 *         name: dateFrom
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: dateTo
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: userId
 *         description: Admin only - view summary for a specific user
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Financial summary
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: object
 *                   properties:
 *                     totalIncome: { type: number }
 *                     totalExpenses: { type: number }
 *                     netBalance: { type: number }
 *                     transactionCount: { type: integer }
 */
dashboardRouter.get(
  "/summary",
  validate({ query: dashboardQuerySchema }),
  dashController.getSummary as never
);

/**
 * @openapi
 * /dashboard/category-totals:
 *   get:
 *     tags: [Dashboard]
 *     summary: Get income/expense breakdown by category (Analyst+)
 *     parameters:
 *       - in: query
 *         name: dateFrom
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: dateTo
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Category breakdown
 */
dashboardRouter.get(
  "/category-totals",
  validate({ query: dashboardQuerySchema }),
  dashController.getCategoryTotals as never
);

/**
 * @openapi
 * /dashboard/trends/monthly:
 *   get:
 *     tags: [Dashboard]
 *     summary: Get monthly income/expense trends (Analyst+)
 *     parameters:
 *       - in: query
 *         name: dateFrom
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: dateTo
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Monthly trends
 */
dashboardRouter.get(
  "/trends/monthly",
  validate({ query: dashboardQuerySchema }),
  dashController.getMonthlyTrends as never
);

/**
 * @openapi
 * /dashboard/trends/weekly:
 *   get:
 *     tags: [Dashboard]
 *     summary: Get weekly income/expense trends (Analyst+)
 *     parameters:
 *       - in: query
 *         name: dateFrom
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: dateTo
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Weekly trends
 */
dashboardRouter.get(
  "/trends/weekly",
  validate({ query: dashboardQuerySchema }),
  dashController.getWeeklyTrends as never
);

/**
 * @openapi
 * /dashboard/recent-activity:
 *   get:
 *     tags: [Dashboard]
 *     summary: Get recent transactions (Analyst+)
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10, maximum: 50 }
 *     responses:
 *       200:
 *         description: Recent transactions list
 */
dashboardRouter.get(
  "/recent-activity",
  validate({ query: recentActivityQuerySchema }),
  dashController.getRecentActivity as never
);
