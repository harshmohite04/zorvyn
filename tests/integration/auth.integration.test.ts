import request from "supertest";
import { createApp } from "../../src/app";
import { testPrisma, createTestUser, TEST_PASSWORD } from "../helpers";

const app = createApp();

describe("Auth API", () => {
  describe("POST /api/v1/auth/register", () => {
    it("registers a new user and returns tokens", async () => {
      const res = await request(app).post("/api/v1/auth/register").send({
        email: "newuser@example.com",
        password: "Password1",
        firstName: "New",
        lastName: "User",
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty("accessToken");
      expect(res.body.data).toHaveProperty("refreshToken");
    });

    it("rejects duplicate email", async () => {
      await createTestUser({ email: "dup@example.com" });
      const res = await request(app).post("/api/v1/auth/register").send({
        email: "dup@example.com",
        password: "Password1",
        firstName: "Dup",
        lastName: "User",
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it("rejects weak password", async () => {
      const res = await request(app).post("/api/v1/auth/register").send({
        email: "weak@example.com",
        password: "short",
        firstName: "Weak",
        lastName: "User",
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("rejects missing fields", async () => {
      const res = await request(app).post("/api/v1/auth/register").send({
        email: "nofname@example.com",
        password: "Password1",
      });

      expect(res.status).toBe(400);
    });
  });

  describe("POST /api/v1/auth/login", () => {
    it("returns tokens for valid credentials", async () => {
      await createTestUser({ email: "login@example.com" });
      const res = await request(app).post("/api/v1/auth/login").send({
        email: "login@example.com",
        password: TEST_PASSWORD,
      });

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty("accessToken");
      expect(res.body.data).toHaveProperty("refreshToken");
    });

    it("rejects wrong password", async () => {
      await createTestUser({ email: "wrong@example.com" });
      const res = await request(app).post("/api/v1/auth/login").send({
        email: "wrong@example.com",
        password: "BadPassword1",
      });

      expect(res.status).toBe(401);
    });

    it("rejects unknown email", async () => {
      const res = await request(app).post("/api/v1/auth/login").send({
        email: "nobody@example.com",
        password: "Password1",
      });

      expect(res.status).toBe(401);
    });

    it("rejects inactive user", async () => {
      await createTestUser({ email: "inactive@example.com", isActive: false });
      const res = await request(app).post("/api/v1/auth/login").send({
        email: "inactive@example.com",
        password: TEST_PASSWORD,
      });

      expect(res.status).toBe(401);
    });
  });

  describe("POST /api/v1/auth/refresh", () => {
    it("returns a new token pair", async () => {
      // Register to get tokens
      const registerRes = await request(app).post("/api/v1/auth/register").send({
        email: "refresh@example.com",
        password: "Password1",
        firstName: "Refresh",
        lastName: "User",
      });
      const { refreshToken } = registerRes.body.data;

      const res = await request(app)
        .post("/api/v1/auth/refresh")
        .send({ refreshToken });

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty("accessToken");
      expect(res.body.data.refreshToken).not.toBe(refreshToken); // token rotated
    });

    it("rejects invalid refresh token", async () => {
      const res = await request(app)
        .post("/api/v1/auth/refresh")
        .send({ refreshToken: "invalid_token" });

      expect(res.status).toBe(401);
    });

    it("rejects already-used (rotated) refresh token", async () => {
      const registerRes = await request(app).post("/api/v1/auth/register").send({
        email: "rotate@example.com",
        password: "Password1",
        firstName: "Rotate",
        lastName: "User",
      });
      const { refreshToken } = registerRes.body.data;

      // First use
      await request(app).post("/api/v1/auth/refresh").send({ refreshToken });

      // Second use of same token should fail
      const res = await request(app)
        .post("/api/v1/auth/refresh")
        .send({ refreshToken });

      expect(res.status).toBe(401);
    });
  });
});
