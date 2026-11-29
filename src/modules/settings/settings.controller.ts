import { prisma } from '../../config/prisma';
import { asyncHandler, ok } from '../../lib/http';
import { integrationSchema } from './settings.schemas';

export const listIntegrations = asyncHandler(async (_req, res) => {
  const integrations = await prisma.integration.findMany({ orderBy: { createdAt: 'asc' } });
  ok(res, integrations);
});

export const createIntegration = asyncHandler(async (req, res) => {
  const input = integrationSchema.parse(req.body);
  const integration = await prisma.integration.create({ data: input });
  ok(res, integration, 201);
});

export const updateIntegration = asyncHandler(async (req, res) => {
  const input = integrationSchema.partial().parse(req.body);
  const integration = await prisma.integration.update({ where: { id: req.params.id }, data: input });
  ok(res, integration);
});

export const roleMatrix = asyncHandler(async (_req, res) => {
  ok(res, {
    ADMIN: ['dashboard:read', 'clients:read', 'clients:write', 'clients:deactivate', 'tickets:read', 'tickets:write', 'users:manage', 'settings:manage'],
    AGENT: ['dashboard:read', 'clients:read', 'clients:write', 'tickets:read', 'tickets:write'],
    VIEWER: ['dashboard:read', 'clients:read', 'tickets:read'],
  });
});
