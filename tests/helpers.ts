import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export const testPrisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL,
    },
  },
});

export const TEST_PASSWORD = "Password1";
export const TEST_PASSWORD_HASH = bcrypt.hashSync(TEST_PASSWORD, 4); // low rounds for speed

export async function createTestUser(overrides: Partial<{
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  isActive: boolean;
}> = {}) {
  return testPrisma.user.create({
    data: {
      email: overrides.email ?? `test-${Date.now()}@example.com`,
      passwordHash: TEST_PASSWORD_HASH,
      firstName: overrides.firstName ?? "Test",
      lastName: overrides.lastName ?? "User",
      role: overrides.role ?? Role.VIEWER,
      isActive: overrides.isActive ?? true,
    },
  });
}

export function getAuthToken(user: { id: string; email: string; role: Role; isActive: boolean }): string {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    process.env.JWT_ACCESS_SECRET ?? "test-access-secret-at-least-16-chars",
    { expiresIn: "15m" }
  );
}

export async function createTestTransaction(
  userId: string,
  overrides: Partial<{
    amount: number;
    type: "INCOME" | "EXPENSE";
    category: string;
    date: Date;
    notes: string;
  }> = {}
) {
  return testPrisma.transaction.create({
    data: {
      userId,
      amount: overrides.amount ?? 100.0,
      type: overrides.type ?? "INCOME",
      category: overrides.category ?? "Salary",
      date: overrides.date ?? new Date("2024-01-15"),
      notes: overrides.notes,
    },
  });
}
