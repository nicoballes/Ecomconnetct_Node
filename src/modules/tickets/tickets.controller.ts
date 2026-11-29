import type { Request } from 'express';
import { prisma } from '../../config/prisma';
import { AppError, asyncHandler, ok } from '../../lib/http';
import { createTicketSchema, replySchema, statusSchema } from './tickets.schemas';

export const listTickets = asyncHandler(async (req, res) => {
  const search = String(req.query.search || '').trim();
  const status = String(req.query.status || '');
  const tickets = await prisma.ticket.findMany({
    where: {
      ...(status && ['OPEN', 'IN_PROGRESS', 'CLOSED'].includes(status) ? { status: status as 'OPEN' | 'IN_PROGRESS' | 'CLOSED' } : {}),
      ...(search ? { OR: [{ subject: { contains: search } }, { code: { contains: search } }, { client: { name: { contains: search } } }] } : {}),
    },
    orderBy: { updatedAt: 'desc' },
    include: { client: { select: { id: true, name: true, email: true } }, assignee: { select: { name: true } }, _count: { select: { messages: true } } },
  });
  ok(res, tickets);
});

export const getTicket = asyncHandler(async (req, res) => {
  const ticket = await prisma.ticket.findUnique({ where: { id: req.params.id }, include: { client: true, assignee: { select: { id: true, name: true } }, messages: { orderBy: { createdAt: 'asc' }, include: { sender: { select: { id: true, name: true, role: true } } } } } });
  if (!ticket) throw new AppError(404, 'No se encontró el ticket.');
  ok(res, ticket);
});

export const createTicket = asyncHandler(async (req: Request, res) => {
  const input = createTicketSchema.parse(req.body);
  const client = await prisma.client.findUnique({ where: { id: input.clientId } });
  if (!client) throw new AppError(404, 'No se encontró el cliente asociado.');
  const code = `TK-${Date.now().toString().slice(-8)}`;
  const ticket = await prisma.ticket.create({
    data: {
      ...input,
      code,
      assigneeId: req.user!.id,
      ...(input.description ? { messages: { create: { senderId: req.user!.id, body: input.description } } } : {}),
    },
  });
  ok(res, ticket, 201);
});

export const replyTicket = asyncHandler(async (req: Request, res) => {
  const input = replySchema.parse(req.body);
  const ticket = await prisma.ticket.findUnique({ where: { id: req.params.id } });
  if (!ticket) throw new AppError(404, 'No se encontró el ticket.');
  if (ticket.status === 'CLOSED') throw new AppError(400, 'No puedes responder un ticket cerrado.');
  const message = await prisma.ticketMessage.create({ data: { ticketId: ticket.id, senderId: req.user!.id, body: input.body }, include: { sender: { select: { name: true, role: true } } } });
  if (ticket.status === 'OPEN') await prisma.ticket.update({ where: { id: ticket.id }, data: { status: 'IN_PROGRESS', assigneeId: req.user!.id } });
  ok(res, message, 201);
});

export const updateTicketStatus = asyncHandler(async (req, res) => {
  const input = statusSchema.parse(req.body);
  const ticket = await prisma.ticket.update({ where: { id: req.params.id }, data: { status: input.status } });
  ok(res, ticket);
});
