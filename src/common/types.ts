import { Request } from "express";
import { Role } from "@prisma/client";

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  isActive: boolean;
}

export interface AuthenticatedRequest extends Request {
  user: AuthUser;
}

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface DateRangeFilter {
  dateFrom?: Date;
  dateTo?: Date;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}
