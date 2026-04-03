import request from "supertest";
import { Role } from "@prisma/client";
import { createApp } from "../../src/app";
import { createTestUser, createTestTransaction, getAuthToken } from "../helpers";

const app = createApp();

describe("Dashboard API", () => {
  describe("Access control", () => {
    it("viewer is denied access to all dashboard endpoints", async () => {
      const viewer = await createTestUser({ email: "viewerdash@example.com", role: Role.VIEWER });
      const token = getAuthToken(viewer);
      const endpoints = [
        "/api/v1/dashboard/summary",
        "/api/v1/dashboard/category-totals",
        "/api/v1/dashboard/trends/monthly",
        "/api/v1/dashboard/trends/weekly",
        "/api/v1/dashboard/recent-activity",
      ];

      for (const endpoint of endpoints) {
        const res = await request(app).get(endpoint).set("Authorization", `Bearer ${token}`);
        expect(res.status).toBe(403);
      }
    });

    it("analyst can access all dashboard endpoints", async () => {
      const analyst = await createTestUser({ email: "analystdash@example.com", role: Role.ANALYST });
      const token = getAuthToken(analyst);
      const endpoints = [
        "/api/v1/dashboard/summary",
        "/api/v1/dashboard/category-totals",
        "/api/v1/dashboard/trends/monthly",
        "/api/v1/dashboard/trends/weekly",
        "/api/v1/dashboard/recent-activity",
      ];

      for (const endpoint of endpoints) {
        const res = await request(app).get(endpoint).set("Authorization", `Bearer ${token}`);
        expect(res.status).toBe(200);
      }
    });
  });

  describe("GET /api/v1/dashboard/summary", () => {
    it("returns correct totals based on seeded data", async () => {
      const analyst = await createTestUser({ email: "analystsum@example.com", role: Role.ANALYST });
      await createTestTransaction(analyst.id, { amount: 5000, type: "INCOME" });
      await createTestTransaction(analyst.id, { amount: 1500, type: "INCOME" });
      await createTestTransaction(analyst.id, { amount: 800, type: "EXPENSE" });
      const token = getAuthToken(analyst);

      const res = await request(app)
        .get("/api/v1/dashboard/summary")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.totalIncome).toBe(6500);
      expect(res.body.data.totalExpenses).toBe(800);
      expect(res.body.data.netBalance).toBe(5700);
      expect(res.body.data.transactionCount).toBe(3);
    });

    it("returns zeros when no transactions exist", async () => {
      const analyst = await createTestUser({ email: "analystempty@example.com", role: Role.ANALYST });
      const token = getAuthToken(analyst);

      const res = await request(app)
        .get("/api/v1/dashboard/summary")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.totalIncome).toBe(0);
      expect(res.body.data.totalExpenses).toBe(0);
      expect(res.body.data.netBalance).toBe(0);
    });

    it("scopes summary to requesting user's data only", async () => {
      const analyst = await createTestUser({ email: "analystscope@example.com", role: Role.ANALYST });
      const other = await createTestUser({ email: "otherdash@example.com" });
      await createTestTransaction(analyst.id, { amount: 1000, type: "INCOME" });
      await createTestTransaction(other.id, { amount: 9999, type: "INCOME" }); // should not appear
      const token = getAuthToken(analyst);

      const res = await request(app)
        .get("/api/v1/dashboard/summary")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.totalIncome).toBe(1000);
    });

    it("filters by date range", async () => {
      const analyst = await createTestUser({ email: "analystdate@example.com", role: Role.ANALYST });
      await createTestTransaction(analyst.id, { amount: 1000, type: "INCOME", date: new Date("2024-03-15") });
      await createTestTransaction(analyst.id, { amount: 2000, type: "INCOME", date: new Date("2024-07-10") });
      const token = getAuthToken(analyst);

      const res = await request(app)
        .get("/api/v1/dashboard/summary?dateFrom=2024-01-01&dateTo=2024-06-30")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.totalIncome).toBe(1000);
    });
  });

  describe("GET /api/v1/dashboard/category-totals", () => {
    it("returns grouped income and expense per category", async () => {
      const analyst = await createTestUser({ email: "analystcat@example.com", role: Role.ANALYST });
      await createTestTransaction(analyst.id, { amount: 3000, type: "INCOME", category: "Salary" });
      await createTestTransaction(analyst.id, { amount: 500, type: "INCOME", category: "Freelance" });
      await createTestTransaction(analyst.id, { amount: 200, type: "EXPENSE", category: "Food" });
      const token = getAuthToken(analyst);

      const res = await request(app)
        .get("/api/v1/dashboard/category-totals")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);

      const salary = res.body.data.find((c: { category: string }) => c.category === "Salary");
      expect(salary).toBeDefined();
      expect(salary.income).toBe(3000);
      expect(salary.expense).toBe(0);
      expect(salary.net).toBe(3000);

      const food = res.body.data.find((c: { category: string }) => c.category === "Food");
      expect(food).toBeDefined();
      expect(food.expense).toBe(200);
    });
  });

  describe("GET /api/v1/dashboard/recent-activity", () => {
    it("returns the most recent transactions (default 10)", async () => {
      const analyst = await createTestUser({ email: "analystrecent@example.com", role: Role.ANALYST });
      for (let i = 0; i < 12; i++) {
        await createTestTransaction(analyst.id);
      }
      const token = getAuthToken(analyst);

      const res = await request(app)
        .get("/api/v1/dashboard/recent-activity")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(10);
    });

    it("respects custom limit", async () => {
      const analyst = await createTestUser({ email: "analystlimit@example.com", role: Role.ANALYST });
      for (let i = 0; i < 5; i++) {
        await createTestTransaction(analyst.id);
      }
      const token = getAuthToken(analyst);

      const res = await request(app)
        .get("/api/v1/dashboard/recent-activity?limit=3")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(3);
    });
  });

  describe("GET /api/v1/dashboard/trends/monthly", () => {
    it("returns monthly aggregations", async () => {
      const analyst = await createTestUser({ email: "analystmonth@example.com", role: Role.ANALYST });
      await createTestTransaction(analyst.id, { amount: 1000, type: "INCOME", date: new Date("2024-01-10") });
      await createTestTransaction(analyst.id, { amount: 500, type: "EXPENSE", date: new Date("2024-01-25") });
      await createTestTransaction(analyst.id, { amount: 2000, type: "INCOME", date: new Date("2024-02-15") });
      const token = getAuthToken(analyst);

      const res = await request(app)
        .get("/api/v1/dashboard/trends/monthly?dateFrom=2024-01-01&dateTo=2024-02-28")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);

      const jan = res.body.data.find((r: { period: string }) => r.period === "2024-01");
      expect(jan).toBeDefined();
      expect(jan.income).toBe(1000);
      expect(jan.expense).toBe(500);
      expect(jan.net).toBe(500);
    });
  });
});
