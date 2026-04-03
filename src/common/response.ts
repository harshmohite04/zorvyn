import { Response } from "express";
import { PaginationMeta } from "./types";

export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode = 200,
  message?: string
): void {
  res.status(statusCode).json({
    success: true,
    ...(message && { message }),
    data,
  });
}

export function sendPaginated<T>(
  res: Response,
  data: T[],
  meta: PaginationMeta,
  statusCode = 200
): void {
  res.status(statusCode).json({
    success: true,
    data,
    meta,
  });
}

export function sendNoContent(res: Response): void {
  res.status(204).send();
}
