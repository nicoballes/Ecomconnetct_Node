import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('Demo1234!', 12);
  const accounts = [
    { name: 'María García', email: 'admin@ecomconnect.demo', role: 'ADMIN' as const },
    { name: 'Daniel Vega', email: 'agente@ecomconnect.demo', role: 'AGENT' as const },
    { name: 'Laura Moreno', email: 'viewer@ecomconnect.demo', role: 'VIEWER' as const },
  ];
  const users = [];
  for (const account of accounts) {
    users.push(await prisma.user.upsert({ where: { email: account.email }, update: { name: account.name, role: account.role, active: true }, create: { ...account, passwordHash } }));
  }

  const sampleClients = [
    { name: 'Lucía Fernández', email: 'lucia.fernandez@empresa.co', phone: '+57 314 222 1045', address: 'Calle 93 # 14-20, Bogotá', notes: 'Cliente preferente. Contactar por correo.' },
    { name: 'Carlos Ruiz', email: 'carlos.ruiz@empresa.co', phone: '+57 315 400 2810', address: 'Carrera 7 # 72-41, Bogotá', notes: 'Solicitó información de facturación.' },
    { name: 'Ana Martínez', email: 'ana.martinez@empresa.co', phone: '+57 316 118 9001', address: 'Avenida El Poblado, Medellín', notes: 'Seguimiento comercial pendiente.' },
    { name: 'Javier López', email: 'javier.lopez@empresa.co', phone: '+57 317 555 2010', address: 'Cali, Valle del Cauca', notes: '' },
    { name: 'Marta Sánchez', email: 'marta.sanchez@empresa.co', phone: '+57 310 333 9012', address: 'Barranquilla, Atlántico', notes: 'Prefiere atención telefónica.' },
    { name: 'Diego Torres', email: 'diego.torres@empresa.co', phone: '+57 312 450 7620', address: 'Bucaramanga, Santander', notes: '' },
  ];
  const clients = [];
  for (const item of sampleClients) {
    clients.push(await prisma.client.upsert({ where: { email: item.email }, update: {}, create: item }));
  }

  if (await prisma.clientActivity.count() === 0) {
    for (const client of clients.slice(0, 5)) {
      await prisma.clientActivity.create({ data: { clientId: client.id, actorId: users[0].id, action: 'CREATED', description: `Registro inicial de ${client.name}.` } });
    }
  }

  const existingTickets = await prisma.ticket.count();
  if (existingTickets === 0) {
    const items = [
      { code: 'TK-240017', subject: 'No puedo acceder a mi cuenta', description: 'El cliente no puede completar el inicio de sesión.', clientId: clients[0].id, status: 'OPEN' as const, priority: 'HIGH' as const, assigneeId: users[1].id },
      { code: 'TK-240018', subject: 'Actualizar datos de facturación', description: 'Solicita actualizar los datos de facturación.', clientId: clients[1].id, status: 'IN_PROGRESS' as const, priority: 'MEDIUM' as const, assigneeId: users[1].id },
      { code: 'TK-240019', subject: 'Consulta sobre integración API', description: 'Necesita orientación sobre la integración.', clientId: clients[2].id, status: 'OPEN' as const, priority: 'LOW' as const, assigneeId: users[0].id },
    ];
    for (const item of items) {
      const ticket = await prisma.ticket.create({ data: item });
      await prisma.ticketMessage.create({ data: { ticketId: ticket.id, senderId: users[1].id, body: item.description || 'Solicitud recibida.' } });
    }
  }

  if (await prisma.integration.count() === 0) {
    await prisma.integration.createMany({ data: [
      { name: 'CRM externo', endpoint: 'https://api.example.com/crm', status: 'DISCONNECTED' },
      { name: 'Pasarela de pagos', endpoint: 'https://api.example.com/payments', status: 'DISCONNECTED' },
    ] });
  }
  console.log('Seed completado. Cuentas de demostración creadas.');
}

main().catch((error) => { console.error(error); process.exit(1); }).finally(async () => prisma.$disconnect());
