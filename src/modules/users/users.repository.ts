import { Prisma, Role } from "@prisma/client";
import { prisma } from "../../config/database";

const userSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function findAll(params: {
  skip: number;
  take: number;
  role?: Role;
  isActive?: boolean;
  search?: string;
}) {
  const where: Prisma.UserWhereInput = {
    deletedAt: null,
    ...(params.role && { role: params.role }),
    ...(params.isActive !== undefined && { isActive: params.isActive }),
    ...(params.search && {
      OR: [
        { firstName: { contains: params.search, mode: "insensitive" } },
        { lastName: { contains: params.search, mode: "insensitive" } },
        { email: { contains: params.search, mode: "insensitive" } },
      ],
    }),
  };

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({ where, skip: params.skip, take: params.take, select: userSelect, orderBy: { createdAt: "desc" } }),
    prisma.user.count({ where }),
  ]);

  return { users, total };
}

export async function findById(id: string) {
  return prisma.user.findFirst({
    where: { id, deletedAt: null },
    select: userSelect,
  });
}

export async function findByEmail(email: string) {
  return prisma.user.findFirst({
    where: { email, deletedAt: null },
  });
}

export async function update(id: string, data: Prisma.UserUpdateInput) {
  return prisma.user.update({
    where: { id },
    data,
    select: userSelect,
  });
}

export async function softDelete(id: string) {
  return prisma.user.update({
    where: { id },
    data: { deletedAt: new Date() },
    select: { id: true },
  });
}
