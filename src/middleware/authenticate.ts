import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../common/types";
import { UnauthorizedError } from "../common/errors";
import { verifyAccessToken } from "../utils/jwt";
import { prisma } from "../config/database";

export async function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      throw new UnauthorizedError("Authorization header missing or malformed");
    }

    const token = authHeader.slice(7);
    const payload = verifyAccessToken(token);

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, role: true, isActive: true, deletedAt: true },
    });

    if (!user || user.deletedAt) {
      throw new UnauthorizedError("User account not found");
    }
    if (!user.isActive) {
      throw new UnauthorizedError("User account is inactive");
    }

    req.user = { id: user.id, email: user.email, role: user.role, isActive: user.isActive };
    next();
  } catch (err) {
    next(err);
  }
}
