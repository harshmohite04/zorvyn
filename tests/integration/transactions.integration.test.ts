import request from "supertest";
import { Role } from "@prisma/client";
import { createApp } from "../../src/app";
import { createTestUser, createTestTransaction, getAuthToken } from "../helpers";

const app = createApp();

describe("Transactions API", () => {
  describe("POST /api/v1/transactions (Admin only)", () => {
    it("admin can create a transaction", async () => {
      const admin = await createTestUser({ email: "admintx@example.com", role: Role.ADMIN });
      const token = getAuthToken(admin);

      const res = await request(app)
        .post("/api/v1/transactions")
        .set("Authorization", `Bearer ${token}`)
        .send({
          amount: 1500.00,
          type: "INCOME",
          category: "Salary",
          date: "2024-01-15",
          notes: "January salary",
        });

      expect(res.status).toBe(201);
      expect(res.body.data.amount).toBe("1500");
      expect(res.body.data.type).toBe("INCOME");
      expect(res.body.data.category).toBe("Salary");
    });

    it("viewer cannot create transactions", async () => {
      const viewer = await createTestUser({ email: "viewertx@example.com", role: Role.VIEWER });
      const token = getAuthToken(viewer);

      const res = await request(app)
        .post("/api/v1/transactions")
        .set("Authorization", `Bearer ${token}`)
        .send({ amount: 100, type: "INCOME", category: "Test", date: "2024-01-01" });

      expect(res.status).toBe(403);
    });

    it("validates amount is positive", async () => {
      const admin = await createTestUser({ email: "adminval@example.com", role: Role.ADMIN });
      const token = getAuthToken(admin);

      const res = await request(app)
        .post("/api/v1/transactions")
        .set("Authorization", `Bearer ${token}`)
        .send({ amount: -100, type: "INCOME", category: "Test", date: "2024-01-01" });

      expect(res.status).toBe(400);
    });

    it("validates date format", async () => {
      const admin = await createTestUser({ email: "adminfmt@example.com", role: Role.ADMIN });
      const token = getAuthToken(admin);

      const res = await request(app)
        .post("/api/v1/transactions")
        .set("Authorization", `Bearer ${token}`)
        .send({ amount: 100, type: "INCOME", category: "Test", date: "15-01-2024" });

      expect(res.status).toBe(400);
    });
  });

  describe("GET /api/v1/transactions", () => {
    it("viewer can list their own transactions", async () => {
      const viewer = await createTestUser({ email: "viewerlist@example.com", role: Role.VIEWER });
      await createTestTransaction(viewer.id, { category: "Rent" });
      await createTestTransaction(viewer.id, { type: "EXPENSE", category: "Food" });
      const token = getAuthToken(viewer);

      const res = await request(app)
        .get("/api/v1/transactions")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.meta).toHaveProperty("total", 2);
    });

    it("viewer cannot see another user's transactions", async () => {
      const viewer = await createTestUser({ email: "vieweriso@example.com", role: Role.VIEWER });
      const other = await createTestUser({ email: "otherusr@example.com" });
      await createTestTransaction(other.id, { category: "Secret" });
      const token = getAuthToken(viewer);

      const res = await request(app)
        .get("/api/v1/transactions")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.every((tx: { userId: string }) => tx.userId === viewer.id)).toBe(true);
    });

    it("admin can query another user's transactions via userId param", async () => {
      const admin = await createTestUser({ email: "adminscope@example.com", role: Role.ADMIN });
      const target = await createTestUser({ email: "targetscope@example.com" });
      await createTestTransaction(target.id, { category: "Freelance" });
      const token = getAuthToken(admin);

      const res = await request(app)
        .get(`/api/v1/transactions?userId=${target.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.some((tx: { userId: string }) => tx.userId === target.id)).toBe(true);
    });

    it("filters by type", async () => {
      const user = await createTestUser({ email: "filtertype@example.com" });
      await createTestTransaction(user.id, { type: "INCOME" });
      await createTestTransaction(user.id, { type: "EXPENSE" });
      const token = getAuthToken(user);

      const res = await request(app)
        .get("/api/v1/transactions?type=INCOME")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.every((tx: { type: string }) => tx.type === "INCOME")).toBe(true);
    });

    it("filters by date range", async () => {
      const user = await createTestUser({ email: "filterdate@example.com" });
      await createTestTransaction(user.id, { date: new Date("2024-03-15") });
      await createTestTransaction(user.id, { date: new Date("2024-06-20") });
      const token = getAuthToken(user);

      const res = await request(app)
        .get("/api/v1/transactions?dateFrom=2024-03-01&dateTo=2024-03-31")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
    });

    it("searches by notes", async () => {
      const user = await createTestUser({ email: "filternotes@example.com" });
      await createTestTransaction(user.id, { notes: "freelance project alpha" });
      await createTestTransaction(user.id, { notes: "monthly rent payment" });
      const token = getAuthToken(user);

      const res = await request(app)
        .get("/api/v1/transactions?search=freelance")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
    });

    it("paginates results", async () => {
      const user = await createTestUser({ email: "paginate@example.com" });
      for (let i = 0; i < 5; i++) {
        await createTestTransaction(user.id);
      }
      const token = getAuthToken(user);

      const res = await request(app)
        .get("/api/v1/transactions?page=1&limit=2")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.meta.total).toBe(5);
      expect(res.body.meta.hasNext).toBe(true);
    });
  });

  describe("PATCH /api/v1/transactions/:id", () => {
    it("admin can update a transaction", async () => {
      const admin = await createTestUser({ email: "adminupd@example.com", role: Role.ADMIN });
      const tx = await createTestTransaction(admin.id);
      const token = getAuthToken(admin);

      const res = await request(app)
        .patch(`/api/v1/transactions/${tx.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ category: "Updated", amount: 999.99 });

      expect(res.status).toBe(200);
      expect(res.body.data.category).toBe("Updated");
    });

    it("viewer cannot update a transaction", async () => {
      const admin = await createTestUser({ email: "adminfortx@example.com", role: Role.ADMIN });
      const viewer = await createTestUser({ email: "viewerupd@example.com", role: Role.VIEWER });
      const tx = await createTestTransaction(admin.id);
      const token = getAuthToken(viewer);

      const res = await request(app)
        .patch(`/api/v1/transactions/${tx.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ category: "Hack" });

      expect(res.status).toBe(403);
    });
  });

  describe("DELETE /api/v1/transactions/:id", () => {
    it("admin can soft delete a transaction", async () => {
      const admin = await createTestUser({ email: "admindel@example.com", role: Role.ADMIN });
      const tx = await createTestTransaction(admin.id);
      const token = getAuthToken(admin);

      const res = await request(app)
        .delete(`/api/v1/transactions/${tx.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(204);
    });

    it("deleted transaction is not returned in listings", async () => {
      const admin = await createTestUser({ email: "admindel2@example.com", role: Role.ADMIN });
      const tx = await createTestTransaction(admin.id);
      const token = getAuthToken(admin);

      await request(app)
        .delete(`/api/v1/transactions/${tx.id}`)
        .set("Authorization", `Bearer ${token}`);

      const listRes = await request(app)
        .get("/api/v1/transactions")
        .set("Authorization", `Bearer ${token}`);

      expect(listRes.body.data.every((t: { id: string }) => t.id !== tx.id)).toBe(true);
    });
  });
});
