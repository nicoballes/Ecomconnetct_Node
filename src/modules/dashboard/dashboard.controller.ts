import { TicketStatus, ClientStatus } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { asyncHandler, ok } from '../../lib/http';

export const dashboard = asyncHandler(async (_req, res) => {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  const [totalClients, newClients, activeClients, inactiveClients, openTickets, inProgressTickets, recentTickets, recentActivities, monthly] = await Promise.all([
    prisma.client.count(),
    prisma.client.count({ where: { createdAt: { gte: startOfMonth } } }),
    prisma.client.count({ where: { status: ClientStatus.ACTIVE } }),
    prisma.client.count({ where: { status: ClientStatus.INACTIVE } }),
    prisma.ticket.count({ where: { status: TicketStatus.OPEN } }),
    prisma.ticket.count({ where: { status: TicketStatus.IN_PROGRESS } }),
    prisma.ticket.findMany({ take: 5, orderBy: { createdAt: 'desc' }, include: { client: { select: { name: true } }, assignee: { select: { name: true } } } }),
    prisma.clientActivity.findMany({ take: 6, orderBy: { createdAt: 'desc' }, include: { client: { select: { name: true } }, actor: { select: { name: true } } } }),
    prisma.$queryRaw<Array<{ month: Date; total: bigint }>>`SELECT DATE_FORMAT(createdAt, '%Y-%m-01') AS month, COUNT(*) AS total FROM Client WHERE createdAt >= DATE_SUB(CURDATE(), INTERVAL 5 MONTH) GROUP BY DATE_FORMAT(createdAt, '%Y-%m-01') ORDER BY month ASC`,
  ]);
  ok(res, {
    stats: { totalClients, newClients, activeClients, inactiveClients, openTickets, inProgressTickets, activeRate: totalClients ? Math.round((activeClients / totalClients) * 100) : 0 },
    recentTickets,
    recentActivities,
    monthlyClients: monthly.map((item) => ({ month: new Date(item.month).toLocaleDateString('es-CO', { month: 'short' }), total: Number(item.total) })),
  });
});