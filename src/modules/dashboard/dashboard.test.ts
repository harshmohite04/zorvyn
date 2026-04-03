import { Role } from "@prisma/client";

jest.mock("./dashboard.repository");

import * as dashRepo from "./dashboard.repository";
import * as dashService from "./dashboard.service";

const mockRepo = dashRepo as jest.Mocked<typeof dashRepo>;

const adminUser = { id: "admin-1", email: "admin@example.com", role: Role.ADMIN, isActive: true };
const analystUser = { id: "analyst-1", email: "analyst@example.com", role: Role.ANALYST, isActive: true };

describe("dashboard.service", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("getSummary", () => {
    const mockSummary = {
      totalIncome: 5000,
      totalExpenses: 2000,
      netBalance: 3000,
      transactionCount: 10,
      incomeCount: 6,
      expenseCount: 4,
    };

    it("scopes summary to requesting user", async () => {
      mockRepo.getSummary.mockResolvedValue(mockSummary);
      await dashService.getSummary({}, analystUser);

      expect(mockRepo.getSummary).toHaveBeenCalledWith(
        expect.objectContaining({ userId: analystUser.id })
      );
    });

    it("allows admin to view another user's summary", async () => {
      mockRepo.getSummary.mockResolvedValue(mockSummary);
      await dashService.getSummary({ userId: "other-user" }, adminUser);

      expect(mockRepo.getSummary).toHaveBeenCalledWith(
        expect.objectContaining({ userId: "other-user" })
      );
    });

    it("ignores userId param from non-admin users", async () => {
      mockRepo.getSummary.mockResolvedValue(mockSummary);
      await dashService.getSummary({ userId: "other-user" }, analystUser);

      expect(mockRepo.getSummary).toHaveBeenCalledWith(
        expect.objectContaining({ userId: analystUser.id })
      );
    });

    it("passes date range to repository", async () => {
      mockRepo.getSummary.mockResolvedValue(mockSummary);
      await dashService.getSummary({ dateFrom: "2024-01-01", dateTo: "2024-12-31" }, analystUser);

      expect(mockRepo.getSummary).toHaveBeenCalledWith(
        expect.objectContaining({
          dateFrom: new Date("2024-01-01"),
          dateTo: new Date("2024-12-31"),
        })
      );
    });
  });

  describe("getRecentActivity", () => {
    it("defaults limit to 10", async () => {
      mockRepo.getRecentActivity.mockResolvedValue([]);
      await dashService.getRecentActivity({}, analystUser);

      expect(mockRepo.getRecentActivity).toHaveBeenCalledWith(analystUser.id, 10);
    });

    it("respects custom limit up to 50", async () => {
      mockRepo.getRecentActivity.mockResolvedValue([]);
      await dashService.getRecentActivity({ limit: "30" }, analystUser);

      expect(mockRepo.getRecentActivity).toHaveBeenCalledWith(analystUser.id, 30);
    });

    it("clamps limit to 50", async () => {
      mockRepo.getRecentActivity.mockResolvedValue([]);
      await dashService.getRecentActivity({ limit: "999" }, analystUser);

      expect(mockRepo.getRecentActivity).toHaveBeenCalledWith(analystUser.id, 50);
    });
  });

  describe("getMonthlyTrends", () => {
    it("calls repository with correct filter", async () => {
      mockRepo.getMonthlyTrends.mockResolvedValue([
        { period: "2024-01", income: 1000, expense: 500, net: 500 },
      ]);
      const result = await dashService.getMonthlyTrends({ dateFrom: "2024-01-01" }, analystUser);

      expect(mockRepo.getMonthlyTrends).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: analystUser.id,
          dateFrom: new Date("2024-01-01"),
        })
      );
      expect(result).toHaveLength(1);
    });
  });
});
