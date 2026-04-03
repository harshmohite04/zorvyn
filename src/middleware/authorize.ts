import { Response, NextFunction } from "express";
import { Role } from "@prisma/client";
import { AuthenticatedRequest } from "../common/types";
import { ForbiddenError } from "../common/errors";

export function authorize(...allowedRoles: Role[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new ForbiddenError("Authentication required"));
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(
        new ForbiddenError(
          `This action requires one of these roles: ${allowedRoles.join(", ")}`
        )
      );
      return;
    }
    next();
  };
}
