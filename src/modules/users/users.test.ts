import { NotFoundError, ForbiddenError, BadRequestError, ConflictError } from "../../common/errors";
import { Role } from "@prisma/client";

jest.mock("./users.repository");

import * as usersRepo from "./users.repository";
import * as usersService from "./users.service";

const mockRepo = usersRepo as jest.Mocked<typeof usersRepo>;

const adminUser = { id: "admin-1", email: "admin@example.com", role: Role.ADMIN, isActive: true };
const viewerUser = { id: "viewer-1", email: "viewer@example.com", role: Role.VIEWER, isActive: true };

const storedUser = {
  id: "target-1",
  email: "target@example.com",
  firstName: "Target",
  lastName: "User",
  role: Role.VIEWER,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("users.service", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("findById", () => {
    it("returns user when found", async () => {
      mockRepo.findById.mockResolvedValue(storedUser);
      const result = await usersService.findById("target-1");
      expect(result).toEqual(storedUser);
    });

    it("throws NotFoundError when user missing", async () => {
      mockRepo.findById.mockResolvedValue(null);
      await expect(usersService.findById("bad-id")).rejects.toThrow(NotFoundError);
    });
  });

  describe("update", () => {
    it("allows admin to update any user", async () => {
      mockRepo.findById.mockResolvedValue(storedUser);
      mockRepo.findByEmail.mockResolvedValue(null);
      mockRepo.update.mockResolvedValue({ ...storedUser, firstName: "Updated" });

      const result = await usersService.update("target-1", { firstName: "Updated" }, adminUser);
      expect(result.firstName).toBe("Updated");
    });

    it("allows user to update themselves", async () => {
      const self = { ...storedUser, id: viewerUser.id };
      mockRepo.findById.mockResolvedValue(self);
      mockRepo.findByEmail.mockResolvedValue(null);
      mockRepo.update.mockResolvedValue({ ...self, firstName: "New" });

      const result = await usersService.update(viewerUser.id, { firstName: "New" }, viewerUser);
      expect(result.firstName).toBe("New");
    });

    it("throws ForbiddenError when non-admin tries to update another user", async () => {
      await expect(
        usersService.update("target-1", { firstName: "Hack" }, viewerUser)
      ).rejects.toThrow(ForbiddenError);
    });

    it("throws ConflictError if new email already taken", async () => {
      mockRepo.findById.mockResolvedValue(storedUser);
      mockRepo.findByEmail.mockResolvedValue({ ...storedUser, id: "other-user", passwordHash: "hash", deletedAt: null });

      await expect(
        usersService.update("target-1", { email: "taken@example.com" }, adminUser)
      ).rejects.toThrow(ConflictError);
    });
  });

  describe("changeRole", () => {
    it("allows admin to change another user's role", async () => {
      mockRepo.findById.mockResolvedValue(storedUser);
      mockRepo.update.mockResolvedValue({ ...storedUser, role: Role.ANALYST });

      const result = await usersService.changeRole("target-1", { role: Role.ANALYST }, adminUser);
      expect(result.role).toBe(Role.ANALYST);
    });

    it("throws BadRequestError when admin tries to change own role", async () => {
      await expect(
        usersService.changeRole(adminUser.id, { role: Role.VIEWER }, adminUser)
      ).rejects.toThrow(BadRequestError);
    });
  });

  describe("changeStatus", () => {
    it("allows admin to deactivate another user", async () => {
      mockRepo.findById.mockResolvedValue(storedUser);
      mockRepo.update.mockResolvedValue({ ...storedUser, isActive: false });

      const result = await usersService.changeStatus("target-1", { isActive: false }, adminUser);
      expect(result.isActive).toBe(false);
    });

    it("throws BadRequestError when admin tries to change own status", async () => {
      await expect(
        usersService.changeStatus(adminUser.id, { isActive: false }, adminUser)
      ).rejects.toThrow(BadRequestError);
    });
  });

  describe("softDelete", () => {
    it("allows admin to delete another user", async () => {
      mockRepo.findById.mockResolvedValue(storedUser);
      mockRepo.softDelete.mockResolvedValue({ id: "target-1" });

      await expect(
        usersService.softDelete("target-1", adminUser)
      ).resolves.not.toThrow();
    });

    it("throws BadRequestError when admin tries to delete themselves", async () => {
      await expect(
        usersService.softDelete(adminUser.id, adminUser)
      ).rejects.toThrow(BadRequestError);
    });
  });
});
