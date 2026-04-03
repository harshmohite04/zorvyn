import { Response, NextFunction } from "express";
import * as txService from "./transactions.service";
import { sendSuccess, sendPaginated, sendNoContent } from "../../common/response";
import { AuthenticatedRequest } from "../../common/types";

export async function listTransactions(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { transactions, meta } = await txService.findAll(req.query as never, req.user);
    sendPaginated(res, transactions, meta);
  } catch (err) {
    next(err);
  }
}

export async function getTransaction(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tx = await txService.findById(String(req.params.id), req.user);
    sendSuccess(res, tx);
  } catch (err) {
    next(err);
  }
}

export async function createTransaction(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tx = await txService.create(req.body, req.user);
    sendSuccess(res, tx, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateTransaction(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tx = await txService.update(String(req.params.id), req.body, req.user);
    sendSuccess(res, tx);
  } catch (err) {
    next(err);
  }
}

export async function deleteTransaction(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await txService.softDelete(String(req.params.id), req.user);
    sendNoContent(res);
  } catch (err) {
    next(err);
  }
}
