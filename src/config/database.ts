import { PrismaClient } from "@prisma/client";
import { config } from "./index";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      config.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
    datasources: {
      db: {
        url:
          config.NODE_ENV === "test"
            ? config.TEST_DATABASE_URL ?? config.DATABASE_URL
            : config.DATABASE_URL,
      },
    },
  });

if (config.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export async function connectDatabase(): Promise<void> {
  await prisma.$connect();
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
