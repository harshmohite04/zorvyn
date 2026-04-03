/**
 * RBAC Matrix Test
 * Systematically verifies that each role gets the correct HTTP status
 * on every protected endpoint.
 */
import request from "supertest";
import { Role } from "@prisma/client";
import { createApp } from "../../src/app";
import { createTestUser, createTestTransaction, getAuthToken } from "../helpers";

const app = createApp();

describe("RBAC Matrix", () => {
  let viewerToken: string;
  let analystToken: string;
  let adminToken: string;
  let txId: string;
  let userId: string;

  beforeAll(async () => {
    const viewer = await createTestUser({ email: "rbac-viewer@test.com", role: Role.VIEWER });
    const analyst = await createTestUser({ email: "rbac-analyst@test.com", role: Role.ANALYST });
    const admin = await createTestUser({ email: "rbac-admin@test.com", role: Role.ADMIN });

    viewerToken = getAuthToken(viewer);
    analystToken = getAuthToken(analyst);
    adminToken = getAuthToken(admin);

    const tx = await createTestTransaction(admin.id);
    txId = tx.id;
    userId = viewer.id;
  });

  const testMatrix = [
    // [description, method, path, body, viewer expected, analyst expected, admin expected]
    ["View transactions list", "GET", "/api/v1/transactions", null, 200, 200, 200],
    ["Create transaction", "POST", "/api/v1/transactions",
      { amount: 50, type: "INCOME", category: "Test", date: "2024-01-01" }, 403, 403, 201],
    ["View dashboard summary", "GET", "/api/v1/dashboard/summary", null, 403, 200, 200],
    ["View category totals", "GET", "/api/v1/dashboard/category-totals", null, 403, 200, 200],
    ["View monthly trends", "GET", "/api/v1/dashboard/trends/monthly", null, 403, 200, 200],
    ["View weekly trends", "GET", "/api/v1/dashboard/trends/weekly", null, 403, 200, 200],
    ["View recent activity", "GET", "/api/v1/dashboard/recent-activity", null, 403, 200, 200],
    ["List all users", "GET", "/api/v1/users", null, 403, 403, 200],
  ] as const;

  for (const [desc, method, path, body, viewerExp, analystExp, adminExp] of testMatrix) {
    it(`Viewer: ${desc} → ${viewerExp}`, async () => {
      const req = (request(app) as never as Record<string, (path: string) => request.Test>)[method.toLowerCase()](path)
        .set("Authorization", `Bearer ${viewerToken}`);
      if (body) req.send(body);
      const res = await req;
      expect(res.status).toBe(viewerExp);
    });

    it(`Analyst: ${desc} → ${analystExp}`, async () => {
      const req = (request(app) as never as Record<string, (path: string) => request.Test>)[method.toLowerCase()](path)
        .set("Authorization", `Bearer ${analystToken}`);
      if (body) req.send(body);
      const res = await req;
      expect(res.status).toBe(analystExp);
    });

    it(`Admin: ${desc} → ${adminExp}`, async () => {
      const req = (request(app) as never as Record<string, (path: string) => request.Test>)[method.toLowerCase()](path)
        .set("Authorization", `Bearer ${adminToken}`);
      if (body) req.send(body);
      const res = await req;
      expect(res.status).toBe(adminExp);
    });
  }

  it("Unauthenticated request is rejected with 401", async () => {
    const res = await request(app).get("/api/v1/transactions");
    expect(res.status).toBe(401);
  });

  it("Invalid token is rejected with 401", async () => {
    const res = await request(app)
      .get("/api/v1/transactions")
      .set("Authorization", "Bearer totally.invalid.token");
    expect(res.status).toBe(401);
  });
});
