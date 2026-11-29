import bcrypt from 'bcryptjs';
import { prisma } from '../../config/prisma';
import { asyncHandler, ok } from '../../lib/http';
import { createUserSchema, updateUserSchema } from './users.schemas';

export const listUsers = asyncHandler(async (_req, res) => {
  const users = await prisma.user.findMany({ orderBy: { createdAt: 'desc' }, select: { id: true, name: true, email: true, role: true, active: true, createdAt: true } });
  ok(res, users);
});

export const createUser = asyncHandler(async (req, res) => {
  const input = createUserSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await prisma.user.create({ data: { name: input.name, email: input.email, passwordHash, role: input.role }, select: { id: true, name: true, email: true, role: true, active: true, createdAt: true } });
  ok(res, user, 201);
});

export const updateUser = asyncHandler(async (req, res) => {
  const input = updateUserSchema.parse(req.body);
  const user = await prisma.user.update({ where: { id: req.params.id }, data: input, select: { id: true, name: true, email: true, role: true, active: true, createdAt: true } });
  ok(res, user);
});
