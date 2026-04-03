import { ConflictError, UnauthorizedError } from "../../common/errors";

// Mock Prisma
jest.mock("../../config/database", () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    refreshToken: {
      findUnique: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

// Mock bcrypt
jest.mock("../../utils/hash", () => ({
  hashPassword: jest.fn().mockResolvedValue("hashed_password"),
  comparePassword: jest.fn(),
}));

// Mock JWT
jest.mock("../../utils/jwt", () => ({
  signAccessToken: jest.fn().mockReturnValue("access_token"),
  signRefreshToken: jest.fn().mockReturnValue("refresh_token"),
  verifyRefreshToken: jest.fn(),
  getRefreshTokenExpiry: jest.fn().mockReturnValue(new Date(Date.now() + 86400000)),
}));

import { prisma } from "../../config/database";
import { comparePassword } from "../../utils/hash";
import { verifyRefreshToken } from "../../utils/jwt";
import * as authService from "./auth.service";

const mockPrisma = prisma as jest.Mocked<typeof prisma>;

describe("auth.service", () => {
  beforeEach(() => jest.clearAllMocks());

  const mockUser = {
    id: "user-1",
    email: "test@example.com",
    role: "VIEWER" as const,
    isActive: true,
    deletedAt: null,
    passwordHash: "hashed_password",
  };

  describe("register", () => {
    it("creates a new user and returns tokens", async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (mockPrisma.user.create as jest.Mock).mockResolvedValue(mockUser);
      (mockPrisma.refreshToken.create as jest.Mock).mockResolvedValue({});

      const result = await authService.register({
        email: "test@example.com",
        password: "Password1",
        firstName: "Test",
        lastName: "User",
      });

      expect(result).toEqual({ accessToken: "access_token", refreshToken: "refresh_token" });
      expect(mockPrisma.user.create).toHaveBeenCalledTimes(1);
    });

    it("throws ConflictError if email already exists", async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

      await expect(
        authService.register({
          email: "test@example.com",
          password: "Password1",
          firstName: "Test",
          lastName: "User",
        })
      ).rejects.toThrow(ConflictError);
    });
  });

  describe("login", () => {
    it("returns tokens for valid credentials", async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      (comparePassword as jest.Mock).mockResolvedValue(true);
      (mockPrisma.refreshToken.create as jest.Mock).mockResolvedValue({});

      const result = await authService.login({
        email: "test@example.com",
        password: "Password1",
      });

      expect(result).toEqual({ accessToken: "access_token", refreshToken: "refresh_token" });
    });

    it("throws UnauthorizedError for wrong password", async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      (comparePassword as jest.Mock).mockResolvedValue(false);

      await expect(
        authService.login({ email: "test@example.com", password: "wrong" })
      ).rejects.toThrow(UnauthorizedError);
    });

    it("throws UnauthorizedError for unknown email", async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        authService.login({ email: "nope@example.com", password: "Password1" })
      ).rejects.toThrow(UnauthorizedError);
    });

    it("throws UnauthorizedError for inactive user", async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
        ...mockUser,
        isActive: false,
      });

      await expect(
        authService.login({ email: "test@example.com", password: "Password1" })
      ).rejects.toThrow(UnauthorizedError);
    });

    it("throws UnauthorizedError for soft-deleted user", async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
        ...mockUser,
        deletedAt: new Date(),
      });

      await expect(
        authService.login({ email: "test@example.com", password: "Password1" })
      ).rejects.toThrow(UnauthorizedError);
    });
  });

  describe("refreshTokens", () => {
    it("rotates refresh token and returns new pair", async () => {
      (verifyRefreshToken as jest.Mock).mockReturnValue({ sub: "user-1" });
      (mockPrisma.refreshToken.findUnique as jest.Mock).mockResolvedValue({
        token: "old_refresh",
        userId: "user-1",
        expiresAt: new Date(Date.now() + 86400000),
      });
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      (mockPrisma.refreshToken.delete as jest.Mock).mockResolvedValue({});
      (mockPrisma.refreshToken.create as jest.Mock).mockResolvedValue({});

      const result = await authService.refreshTokens("old_refresh");

      expect(result).toEqual({ accessToken: "access_token", refreshToken: "refresh_token" });
      expect(mockPrisma.refreshToken.delete).toHaveBeenCalledWith({
        where: { token: "old_refresh" },
      });
    });

    it("throws UnauthorizedError for unknown refresh token", async () => {
      (verifyRefreshToken as jest.Mock).mockReturnValue({ sub: "user-1" });
      (mockPrisma.refreshToken.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(authService.refreshTokens("bad_token")).rejects.toThrow(
        UnauthorizedError
      );
    });

    it("throws UnauthorizedError for expired refresh token", async () => {
      (verifyRefreshToken as jest.Mock).mockReturnValue({ sub: "user-1" });
      (mockPrisma.refreshToken.findUnique as jest.Mock).mockResolvedValue({
        token: "old_refresh",
        userId: "user-1",
        expiresAt: new Date(Date.now() - 1000), // expired
      });

      await expect(authService.refreshTokens("old_refresh")).rejects.toThrow(
        UnauthorizedError
      );
    });
  });
});
