import { execSync } from "child_process";

export default async function globalSetup() {
  process.env.NODE_ENV = "test";
  // Run migrations on the test database
  execSync("npx prisma migrate deploy", {
    env: {
      ...process.env,
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL,
    },
    stdio: "inherit",
  });
}
