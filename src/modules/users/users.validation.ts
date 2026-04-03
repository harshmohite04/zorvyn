import { z } from "zod";
import { Role } from "@prisma/client";

export const updateUserSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  email: z.string().email().optional(),
});

export const changeRoleSchema = z.object({
  role: z.nativeEnum(Role),
});

export const changeStatusSchema = z.object({
  isActive: z.boolean(),
});

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().min(1).optional(),
  limit: z.coerce.number().min(1).max(100).optional(),
  role: z.nativeEnum(Role).optional(),
  isActive: z
    .string()
    .transform((v) => v === "true")
    .optional(),
  search: z.string().optional(),
});

export const userIdParamSchema = z.object({
  id: z.string().uuid("Invalid user ID"),
});

export type UpdateUserDto = z.infer<typeof updateUserSchema>;
export type ChangeRoleDto = z.infer<typeof changeRoleSchema>;
export type ChangeStatusDto = z.infer<typeof changeStatusSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
