import { NotFoundError, ForbiddenError } from "../../common/errors";
import { Role } from "@prisma/client";

jest.mock("./transactions.repository");

import * as txRepo from "./transactions.repository";
import * as txService from "./transactions.service";

const mockRepo = txRepo as jest.Mocked<typeof txRepo>;

const adminUser = { id: "admin-1", email: "admin@example.com", role: Role.ADMIN, isActive: true };
const viewerUser = { id: "viewer-1", email: "viewer@example.com", role: Role.VIEWER, isActive: true };

const storedTx = {
  id: "tx-1",
  userId: "viewer-1",
  amount: "100.00" as unknown as import("@prisma/client").Prisma.Decimal,
  type: "INCOME" as const,
  category: "Salary",
  date: new Date("2024-01-15"),
  notes: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("transactions.service", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("findById", () => {
    it("returns transaction for its owner", async () => {
      mockRepo.findById.mockResolvedValue(storedTx);
      const result = await txService.findById("tx-1", viewerUser);
      expect(result).toEqual(storedTx);
    });

    it("returns transaction for admin even if not owner", async () => {
      mockRepo.findById.mockResolvedValue(storedTx);
      const result = await txService.findById("tx-1", adminUser);
      expect(result).toEqual(storedTx);
    });

    it("throws NotFoundError when transaction missing", async () => {
      mockRepo.findById.mockResolvedValue(null);
      await expect(txService.findById("bad-id", viewerUser)).rejects.toThrow(NotFoundError);
    });

    it("throws ForbiddenError when viewer tries to access another user's transaction", async () => {
      const otherUserTx = { ...storedTx, userId: "other-user" };
      mockRepo.findById.mockResolvedValue(otherUserTx);

      await expect(txService.findById("tx-1", viewerUser)).rejects.toThrow(ForbiddenError);
    });
  });

  describe("create", () => {
    it("creates a transaction associated with the requesting user", async () => {
      mockRepo.create.mockResolvedValue(storedTx);

      const result = await txService.create(
        { amount: 100, type: "INCOME", category: "Salary", date: "2024-01-15" },
        adminUser
      );

      expect(mockRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ userId: adminUser.id, amount: 100, type: "INCOME" })
      );
      expect(result).toEqual(storedTx);
    });
  });

  describe("update", () => {
    it("allows admin to update any transaction", async () => {
      mockRepo.findById.mockResolvedValue(storedTx);
      mockRepo.update.mockResolvedValue({ ...storedTx, category: "Bonus" });

      const result = await txService.update("tx-1", { category: "Bonus" }, adminUser);
      expect(result.category).toBe("Bonus");
    });

    it("throws ForbiddenError when viewer tries to update another user's transaction", async () => {
      const otherUserTx = { ...storedTx, userId: "other-user" };
      mockRepo.findById.mockResolvedValue(otherUserTx);

      await expect(
        txService.update("tx-1", { category: "Hack" }, viewerUser)
      ).rejects.toThrow(ForbiddenError);
    });

    it("throws NotFoundError for missing transaction", async () => {
      mockRepo.findById.mockResolvedValue(null);
      await expect(
        txService.update("bad-id", { category: "X" }, adminUser)
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe("softDelete", () => {
    it("allows owner to delete their own transaction", async () => {
      mockRepo.findById.mockResolvedValue(storedTx);
      mockRepo.softDelete.mockResolvedValue({ id: "tx-1" });

      await expect(txService.softDelete("tx-1", viewerUser)).resolves.not.toThrow();
    });

    it("throws ForbiddenError when non-owner tries to delete", async () => {
      const otherUserTx = { ...storedTx, userId: "other-user" };
      mockRepo.findById.mockResolvedValue(otherUserTx);

      await expect(txService.softDelete("tx-1", viewerUser)).rejects.toThrow(ForbiddenError);
    });
  });

  describe("findAll (scoping)", () => {
    it("scopes transactions to requesting user by default", async () => {
      mockRepo.findAll.mockResolvedValue({ transactions: [], total: 0 });
      await txService.findAll({}, viewerUser);

      expect(mockRepo.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ userId: viewerUser.id })
      );
    });

    it("allows admin to query a different user's transactions", async () => {
      mockRepo.findAll.mockResolvedValue({ transactions: [], total: 0 });
      await txService.findAll({ userId: "other-user" }, adminUser);

      expect(mockRepo.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ userId: "other-user" })
      );
    });

    it("ignores userId param from non-admin users", async () => {
      mockRepo.findAll.mockResolvedValue({ transactions: [], total: 0 });
      await txService.findAll({ userId: "other-user" }, viewerUser);

      expect(mockRepo.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ userId: viewerUser.id })
      );
    });
  });
});
