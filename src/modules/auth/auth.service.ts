import { prisma } from "../../config/database";
import { hashPassword, comparePassword } from "../../utils/hash";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  getRefreshTokenExpiry,
} from "../../utils/jwt";
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from "../../common/errors";
import { TokenPair } from "../../common/types";
import { RegisterDto, LoginDto } from "./auth.validation";

export async function register(dto: RegisterDto): Promise<TokenPair> {
  const existing = await prisma.user.findUnique({ where: { email: dto.email } });
  if (existing) throw new ConflictError("Email already in use");

  const passwordHash = await hashPassword(dto.password);
  const user = await prisma.user.create({
    data: {
      email: dto.email,
      passwordHash,
      firstName: dto.firstName,
      lastName: dto.lastName,
    },
  });

  return generateTokenPair(user.id, {
    id: user.id,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  });
}

export async function login(dto: LoginDto): Promise<TokenPair> {
  const user = await prisma.user.findUnique({
    where: { email: dto.email },
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      deletedAt: true,
      passwordHash: true,
    },
  });

  if (!user || user.deletedAt) throw new UnauthorizedError("Invalid credentials");
  if (!user.isActive) throw new UnauthorizedError("Account is inactive");

  const valid = await comparePassword(dto.password, user.passwordHash);
  if (!valid) throw new UnauthorizedError("Invalid credentials");

  return generateTokenPair(user.id, {
    id: user.id,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  });
}

export async function refreshTokens(token: string): Promise<TokenPair> {
  const payload = verifyRefreshToken(token);

  const stored = await prisma.refreshToken.findUnique({ where: { token } });
  if (!stored || stored.expiresAt < new Date()) {
    throw new UnauthorizedError("Refresh token is invalid or expired");
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, email: true, role: true, isActive: true, deletedAt: true },
  });

  if (!user || user.deletedAt || !user.isActive) {
    throw new UnauthorizedError("User account is not available");
  }

  // Rotate: delete old, issue new
  await prisma.refreshToken.delete({ where: { token } });

  return generateTokenPair(user.id, {
    id: user.id,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  });
}

export async function logout(token: string): Promise<void> {
  const stored = await prisma.refreshToken.findUnique({ where: { token } });
  if (!stored) throw new NotFoundError("Refresh token");
  await prisma.refreshToken.delete({ where: { token } });
}

async function generateTokenPair(
  userId: string,
  user: { id: string; email: string; role: import("@prisma/client").Role; isActive: boolean }
): Promise<TokenPair> {
  const accessToken = signAccessToken(user);
  const rawRefreshToken = signRefreshToken(userId);

  await prisma.refreshToken.create({
    data: {
      token: rawRefreshToken,
      userId,
      expiresAt: getRefreshTokenExpiry(),
    },
  });

  return { accessToken, refreshToken: rawRefreshToken };
}
