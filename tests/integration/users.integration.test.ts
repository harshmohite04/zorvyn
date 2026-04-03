import request from "supertest";
import { Role } from "@prisma/client";
import { createApp } from "../../src/app";
import { createTestUser, getAuthToken } from "../helpers";

const app = createApp();

describe("Users API", () => {
  describe("GET /api/v1/users/me", () => {
    it("returns current user profile", async () => {
      const user = await createTestUser({ email: "me@example.com" });
      const token = getAuthToken(user);

      const res = await request(app)
        .get("/api/v1/users/me")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe("me@example.com");
      expect(res.body.data).not.toHaveProperty("passwordHash");
    });

    it("returns 401 without token", async () => {
      const res = await request(app).get("/api/v1/users/me");
      expect(res.status).toBe(401);
    });
  });

  describe("GET /api/v1/users (Admin only)", () => {
    it("returns paginated user list for admin", async () => {
      const admin = await createTestUser({ email: "admin@example.com", role: Role.ADMIN });
      await createTestUser({ email: "u1@example.com" });
      await createTestUser({ email: "u2@example.com" });
      const token = getAuthToken(admin);

      const res = await request(app)
        .get("/api/v1/users")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(3);
      expect(res.body.meta).toHaveProperty("total");
    });

    it("returns 403 for viewer", async () => {
      const viewer = await createTestUser({ email: "viewer@example.com", role: Role.VIEWER });
      const token = getAuthToken(viewer);

      const res = await request(app)
        .get("/api/v1/users")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(403);
    });

    it("supports pagination", async () => {
      const admin = await createTestUser({ email: "adminp@example.com", role: Role.ADMIN });
      const token = getAuthToken(admin);

      const res = await request(app)
        .get("/api/v1/users?page=1&limit=1")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.meta.limit).toBe(1);
    });

    it("supports search by email", async () => {
      const admin = await createTestUser({ email: "admins@example.com", role: Role.ADMIN });
      await createTestUser({ email: "searchable@domain.com" });
      const token = getAuthToken(admin);

      const res = await request(app)
        .get("/api/v1/users?search=searchable")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.some((u: { email: string }) => u.email === "searchable@domain.com")).toBe(true);
    });
  });

  describe("PATCH /api/v1/users/:id/role", () => {
    it("admin can promote a user to analyst", async () => {
      const admin = await createTestUser({ email: "adminr@example.com", role: Role.ADMIN });
      const target = await createTestUser({ email: "promote@example.com", role: Role.VIEWER });
      const token = getAuthToken(admin);

      const res = await request(app)
        .patch(`/api/v1/users/${target.id}/role`)
        .set("Authorization", `Bearer ${token}`)
        .send({ role: "ANALYST" });

      expect(res.status).toBe(200);
      expect(res.body.data.role).toBe("ANALYST");
    });

    it("admin cannot change their own role", async () => {
      const admin = await createTestUser({ email: "adminself@example.com", role: Role.ADMIN });
      const token = getAuthToken(admin);

      const res = await request(app)
        .patch(`/api/v1/users/${admin.id}/role`)
        .set("Authorization", `Bearer ${token}`)
        .send({ role: "VIEWER" });

      expect(res.status).toBe(400);
    });

    it("viewer cannot change roles", async () => {
      const viewer = await createTestUser({ email: "viewerr@example.com", role: Role.VIEWER });
      const target = await createTestUser({ email: "targetr@example.com" });
      const token = getAuthToken(viewer);

      const res = await request(app)
        .patch(`/api/v1/users/${target.id}/role`)
        .set("Authorization", `Bearer ${token}`)
        .send({ role: "ADMIN" });

      expect(res.status).toBe(403);
    });
  });

  describe("DELETE /api/v1/users/:id", () => {
    it("admin can soft delete a user", async () => {
      const admin = await createTestUser({ email: "admind@example.com", role: Role.ADMIN });
      const target = await createTestUser({ email: "deleteme@example.com" });
      const token = getAuthToken(admin);

      const res = await request(app)
        .delete(`/api/v1/users/${target.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(204);
    });

    it("admin cannot delete themselves", async () => {
      const admin = await createTestUser({ email: "admindself@example.com", role: Role.ADMIN });
      const token = getAuthToken(admin);

      const res = await request(app)
        .delete(`/api/v1/users/${admin.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(400);
    });
  });

  describe("PATCH /api/v1/users/:id/status", () => {
    it("admin can deactivate a user", async () => {
      const admin = await createTestUser({ email: "admins2@example.com", role: Role.ADMIN });
      const target = await createTestUser({ email: "deactivate@example.com" });
      const token = getAuthToken(admin);

      const res = await request(app)
        .patch(`/api/v1/users/${target.id}/status`)
        .set("Authorization", `Bearer ${token}`)
        .send({ isActive: false });

      expect(res.status).toBe(200);
      expect(res.body.data.isActive).toBe(false);
    });
  });
});
