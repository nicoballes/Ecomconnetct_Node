import type { Request, Response } from 'express';
import { ClientStatus } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError, asyncHandler, ok } from '../../lib/http';
import { clientSchema, clientUpdateSchema } from './clients.schemas';

export const listClients = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
  const search = String(req.query.search || '').trim();
  const status = req.query.status as ClientStatus | undefined;
  const dateFromValue = req.query.dateFrom ? new Date(String(req.query.dateFrom)) : undefined;
  const dateFrom = dateFromValue && !Number.isNaN(dateFromValue.getTime()) ? dateFromValue : undefined;
  const where = {
    ...(search ? { OR: [{ name: { contains: search } }, { email: { contains: search } }, { phone: { contains: search } }] } : {}),
    ...(status && Object.values(ClientStatus).includes(status) ? { status } : {}),
    ...(dateFrom ? { createdAt: { gte: dateFrom } } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.client.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
    prisma.client.count({ where }),
  ]);
  ok(res, { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const getClient = asyncHandler(async (req: Request, res: Response) => {
  const client = await prisma.client.findUnique({
    where: { id: req.params.id },
    include: { activities: { orderBy: { createdAt: 'desc' }, take: 20, include: { actor: { select: { name: true } } } }, _count: { select: { tickets: true } } },
  });
  if (!client) throw new AppError(404, 'No se encontró el cliente.');
  ok(res, client);
});

export const createClient = asyncHandler(async (req: Request, res: Response) => {
  const input = clientSchema.parse(req.body);
  const client = await prisma.client.create({ data: input });
  await prisma.clientActivity.create({ data: { clientId: client.id, actorId: req.user!.id, action: 'CREATED', description: 'Cliente creado en el sistema.' } });
  ok(res, client, 201);
});

export const updateClient = asyncHandler(async (req: Request, res: Response) => {
  const input = clientUpdateSchema.parse(req.body);
  const current = await prisma.client.findUnique({ where: { id: req.params.id } });
  if (!current) throw new AppError(404, 'No se encontró el cliente.');
  const client = await prisma.client.update({ where: { id: current.id }, data: input });
  await prisma.clientActivity.create({ data: { clientId: client.id, actorId: req.user!.id, action: 'UPDATED', description: 'Información del cliente actualizada.' } });
  ok(res, client);
});

export const deactivateClient = asyncHandler(async (req: Request, res: Response) => {
  const current = await prisma.client.findUnique({ where: { id: req.params.id } });
  if (!current) throw new AppError(404, 'No se encontró el cliente.');
  const client = await prisma.client.update({ where: { id: current.id }, data: { status: current.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' } });
  await prisma.clientActivity.create({ data: { clientId: client.id, actorId: req.user!.id, action: client.status, description: client.status === 'ACTIVE' ? 'Cliente reactivado.' : 'Cliente desactivado; se conserva su historial.' } });
  ok(res, client);
});
