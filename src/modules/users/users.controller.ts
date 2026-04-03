import { Response, NextFunction } from "express";
import * as usersService from "./users.service";
import { sendSuccess, sendPaginated, sendNoContent } from "../../common/response";
import { AuthenticatedRequest } from "../../common/types";

export async function listUsers(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { users, meta } = await usersService.findAll(req.query as never);
    sendPaginated(res, users, meta);
  } catch (err) {
    next(err);
  }
}

export async function getMe(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await usersService.findById(req.user.id);
    sendSuccess(res, user);
  } catch (err) {
    next(err);
  }
}

export async function getUserById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await usersService.findById(String(req.params.id));
    sendSuccess(res, user);
  } catch (err) {
    next(err);
  }
}

export async function updateUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await usersService.update(String(req.params.id), req.body, req.user);
    sendSuccess(res, user);
  } catch (err) {
    next(err);
  }
}

export async function changeRole(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await usersService.changeRole(String(req.params.id), req.body, req.user);
    sendSuccess(res, user);
  } catch (err) {
    next(err);
  }
}

export async function changeStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await usersService.changeStatus(String(req.params.id), req.body, req.user);
    sendSuccess(res, user);
  } catch (err) {
    next(err);
  }
}

export async function deleteUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await usersService.softDelete(String(req.params.id), req.user);
    sendNoContent(res);
  } catch (err) {
    next(err);
  }
}
