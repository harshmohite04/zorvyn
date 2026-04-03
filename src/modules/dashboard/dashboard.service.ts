import { Role } from "@prisma/client";
import * as dashRepo from "./dashboard.repository";
import { ForbiddenError } from "../../common/errors";
import { AuthUser } from "../../common/types";

export interface DashboardQuery {
  dateFrom?: string;
  dateTo?: string;
  userId?: string;
  limit?: string;
}

function resolveUserId(query: DashboardQuery, requestingUser: AuthUser): string {
  if (requestingUser.role === Role.ADMIN && query.userId) {
    return query.userId;
  }
  return requestingUser.id;
}

function buildFilter(query: DashboardQuery, userId: string) {
  return {
    userId,
    dateFrom: query.dateFrom ? new Date(query.dateFrom) : undefined,
    dateTo: query.dateTo ? new Date(query.dateTo) : undefined,
  };
}

export async function getSummary(query: DashboardQuery, requestingUser: AuthUser) {
  const userId = resolveUserId(query, requestingUser);
  return dashRepo.getSummary(buildFilter(query, userId));
}

export async function getCategoryTotals(
  query: DashboardQuery,
  requestingUser: AuthUser
) {
  const userId = resolveUserId(query, requestingUser);
  return dashRepo.getCategoryTotals(buildFilter(query, userId));
}

export async function getMonthlyTrends(
  query: DashboardQuery,
  requestingUser: AuthUser
) {
  const userId = resolveUserId(query, requestingUser);
  return dashRepo.getMonthlyTrends(buildFilter(query, userId));
}

export async function getWeeklyTrends(
  query: DashboardQuery,
  requestingUser: AuthUser
) {
  const userId = resolveUserId(query, requestingUser);
  return dashRepo.getWeeklyTrends(buildFilter(query, userId));
}

export async function getRecentActivity(
  query: DashboardQuery,
  requestingUser: AuthUser
) {
  const userId = resolveUserId(query, requestingUser);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  return dashRepo.getRecentActivity(userId, limit);
}
