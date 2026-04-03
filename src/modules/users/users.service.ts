import { Role } from "@prisma/client";
import * as usersRepo from "./users.repository";
import {
  NotFoundError,
  ForbiddenError,
  ConflictError,
  BadRequestError,
} from "../../common/errors";
import { AuthUser, PaginationParams } from "../../common/types";
import {
  UpdateUserDto,
  ChangeRoleDto,
  ChangeStatusDto,
  ListUsersQuery,
} from "./users.validation";
import { parsePagination, buildPaginationMeta } from "../../common/pagination";

export async function findAll(query: ListUsersQuery) {
  const { page, limit, skip } = parsePagination(query as Record<string, unknown>);
  const { users, total } = await usersRepo.findAll({
    skip,
    take: limit,
    role: query.role,
    isActive: query.isActive,
    search: query.search,
  });
  const meta = buildPaginationMeta(page, limit, total);
  return { users, meta };
}

export async function findById(id: string) {
  const user = await usersRepo.findById(id);
  if (!user) throw new NotFoundError("User");
  return user;
}

export async function update(
  targetId: string,
  dto: UpdateUserDto,
  requestingUser: AuthUser
) {
  // Non-admins can only update themselves
  if (requestingUser.role !== Role.ADMIN && requestingUser.id !== targetId) {
    throw new ForbiddenError("You can only update your own profile");
  }

  await findById(targetId); // throws NotFoundError if not found

  // Check email uniqueness if changing email
  if (dto.email) {
    const existing = await usersRepo.findByEmail(dto.email);
    if (existing && existing.id !== targetId) {
      throw new ConflictError("Email already in use");
    }
  }

  return usersRepo.update(targetId, dto);
}

export async function changeRole(
  targetId: string,
  dto: ChangeRoleDto,
  requestingUser: AuthUser
) {
  if (requestingUser.id === targetId) {
    throw new BadRequestError("You cannot change your own role");
  }
  await findById(targetId);
  return usersRepo.update(targetId, { role: dto.role });
}

export async function changeStatus(
  targetId: string,
  dto: ChangeStatusDto,
  requestingUser: AuthUser
) {
  if (requestingUser.id === targetId) {
    throw new BadRequestError("You cannot change your own status");
  }
  await findById(targetId);
  return usersRepo.update(targetId, { isActive: dto.isActive });
}

export async function softDelete(targetId: string, requestingUser: AuthUser) {
  if (requestingUser.id === targetId) {
    throw new BadRequestError("You cannot delete your own account");
  }
  await findById(targetId);
  return usersRepo.softDelete(targetId);
}
