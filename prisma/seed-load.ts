/**
 * Seed de volumen para pruebas de carga (JMeter / k6).
 * Agrega por defecto: 20.000 clientes, 20.000 actividades, 50.000 tickets y ~100.000 mensajes.
 * NO borra nada: solo inserta datos marcados con el dominio @carga.demo.
 *
 * Uso (desde la carpeta node):  npx tsx prisma/seed-load.ts
 * Requisito: haber corrido antes el seed base (usuarios admin y agente).
 * Para deshacerlo:  DELETE FROM client WHERE email LIKE '%@carga.demo';
 *   (tickets, mensajes y actividades se borran en cascada)
 */
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { Prisma, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const TOTAL_CLIENTS = Number(process.env.SEED_CLIENTS ?? 20000);
const TICKETS_PER_CLIENT = 2.5;
const BATCH = 2000;
const DAY = 86_400_000;

// Generador pseudoaleatorio con semilla fija: los datos son iguales en cada equipo.
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(2026);
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
const pick = <T>(items: T[]): T => items[Math.floor(rand() * items.length)];

const NOMBRES = ['Juan', 'María', 'Carlos', 'Ana', 'Luis', 'Laura', 'Andrés', 'Camila', 'Jorge', 'Valentina', 'Sebastián', 'Daniela', 'Felipe', 'Paula', 'Diego', 'Natalia', 'Santiago', 'Juliana', 'Mateo', 'Sofía', 'Esteban', 'Carolina', 'Julián', 'Manuela', 'Nicolás', 'Isabela', 'Alejandro', 'Mariana', 'David', 'Lucía'];
const APELLIDOS = ['García', 'Rodríguez', 'Martínez', 'López', 'Hernández', 'Gómez', 'Díaz', 'Ramírez', 'Torres', 'Vargas', 'Castro', 'Rojas', 'Moreno', 'Jiménez', 'Ortiz', 'Salazar', 'Cárdenas', 'Mejía', 'Restrepo', 'Quintero', 'Londoño', 'Zapata', 'Ospina', 'Cortés'];
const CIUDADES = ['Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Bucaramanga', 'Cartagena', 'Pereira', 'Buga', 'Manizales', 'Cúcuta'];
const ASUNTOS = ['Pedido no llegó', 'Solicitud de factura', 'Cambio de dirección de envío', 'Reembolso pendiente', 'Producto defectuoso', 'Error en el pago', 'Consulta de garantía', 'Seguimiento de envío', 'Cancelación de pedido', 'Actualización de datos'];
const RESPUESTAS = ['Recibimos su solicitud y la estamos revisando.', 'Necesitamos un dato adicional para continuar.', 'Ya escalamos el caso al área responsable.', 'El caso quedó resuelto, quedamos atentos.'];

async function insertInBatches<T>(rows: T[], insert: (chunk: T[]) => Promise<unknown>, label: string) {
  const t0 = Date.now();
  for (let i = 0; i < rows.length; i += BATCH) {
    await insert(rows.slice(i, i + BATCH));
  }
  console.log(`  ${label}: ${rows.length.toLocaleString('es-CO')} filas en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}

async function main() {
  const previos = await prisma.client.count({ where: { email: { endsWith: '@carga.demo' } } });
  if (previos > 0) {
    console.log(`Ya existen ${previos} clientes de carga. No se agrega nada.`);
    console.log("Para repetir: DELETE FROM client WHERE email LIKE '%@carga.demo';");
    return;
  }

  const staff = await prisma.user.findMany({
    where: { role: { in: ['ADMIN', 'AGENT'] }, active: true },
    select: { id: true, role: true },
  });
  if (staff.length === 0) throw new Error('No hay usuarios ADMIN/AGENT. Ejecuta primero el seed base: npx prisma db seed');
  const staffIds = staff.map((u) => u.id);
  const adminId = staff.find((u) => u.role === 'ADMIN')?.id ?? staffIds[0];

  const now = Date.now();
  const hace = (dias: number) => new Date(now - dias * DAY - int(0, DAY - 1));

  // ---- clientes (3,5 % se registran en los últimos 28 días; 88 % activos)
  const clients: Prisma.ClientCreateManyInput[] = [];
  for (let i = 1; i <= TOTAL_CLIENTS; i++) {
    const creado = rand() < 0.035 ? hace(int(0, 28)) : hace(int(30, 1090));
    clients.push({
      id: randomUUID(),
      name: `${pick(NOMBRES)} ${pick(APELLIDOS)} ${pick(APELLIDOS)}`,
      email: `cliente${i}@carga.demo`,
      phone: `+57 3${int(10, 25)} ${int(100, 999)} ${int(1000, 9999)}`,
      address: `Calle ${int(1, 99)} # ${int(1, 99)}-${int(1, 99)}, ${pick(CIUDADES)}`,
      notes: rand() < 0.3 ? 'Cliente de prueba de carga.' : null,
      status: rand() < 0.88 ? 'ACTIVE' : 'INACTIVE',
      createdAt: creado,
      updatedAt: creado,
    });
  }

  // ---- actividades (una de creación por cliente)
  const activities: Prisma.ClientActivityCreateManyInput[] = clients.map((c) => ({
    id: randomUUID(),
    action: 'CREATED',
    description: `Registro inicial de ${c.name}.`,
    clientId: c.id as string,
    actorId: adminId,
    createdAt: c.createdAt as Date,
  }));

  // ---- tickets (12 % abiertos, 8 % en progreso, 80 % cerrados) y sus mensajes (1 a 3)
  const tickets: Prisma.TicketCreateManyInput[] = [];
  const messages: Prisma.TicketMessageCreateManyInput[] = [];
  const totalTickets = Math.round(TOTAL_CLIENTS * TICKETS_PER_CLIENT);
  for (let n = 1; n <= totalTickets; n++) {
    const r = rand();
    const creado = hace(int(0, 365));
    const ticketId = randomUUID();
    const asunto = pick(ASUNTOS);
    const p = rand();
    tickets.push({
      id: ticketId,
      code: `TK-L${String(n).padStart(7, '0')}`,
      subject: asunto,
      description: `${asunto}. Caso generado para pruebas de carga.`,
      status: r < 0.12 ? 'OPEN' : r < 0.2 ? 'IN_PROGRESS' : 'CLOSED',
      priority: p < 0.3 ? 'LOW' : p < 0.8 ? 'MEDIUM' : 'HIGH',
      clientId: pick(clients).id as string,
      assigneeId: rand() < 0.9 ? pick(staffIds) : null,
      createdAt: creado,
      updatedAt: creado,
    });
    const cuantos = int(1, 3);
    for (let k = 0; k < cuantos; k++) {
      messages.push({
        id: randomUUID(),
        ticketId,
        senderId: pick(staffIds),
        body: pick(RESPUESTAS),
        createdAt: new Date(creado.getTime() + k * 3_600_000),
      });
    }
  }

  console.log('Insertando datos de carga (puede tardar uno o dos minutos)...');
  await insertInBatches(clients, (c) => prisma.client.createMany({ data: c }), 'clientes');
  await insertInBatches(activities, (c) => prisma.clientActivity.createMany({ data: c }), 'actividades');
  await insertInBatches(tickets, (c) => prisma.ticket.createMany({ data: c }), 'tickets');
  await insertInBatches(messages, (c) => prisma.ticketMessage.createMany({ data: c }), 'mensajes');
  console.log('Seed de carga completado.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => prisma.$disconnect());
