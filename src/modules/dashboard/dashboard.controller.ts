import { Response, NextFunction } from "express";
import * as dashService from "./dashboard.service";
import { sendSuccess } from "../../common/response";
import { AuthenticatedRequest } from "../../common/types";

export async function getSummary(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await dashService.getSummary(req.query as never, req.user);
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function getCategoryTotals(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await dashService.getCategoryTotals(req.query as never, req.user);
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function getMonthlyTrends(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await dashService.getMonthlyTrends(req.query as never, req.user);
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function getWeeklyTrends(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await dashService.getWeeklyTrends(req.query as never, req.user);
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function getRecentActivity(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await dashService.getRecentActivity(req.query as never, req.user);
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}
