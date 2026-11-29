import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { HttpError, notFound } from '../lib/errors.js';
import { authenticate, requirePermission, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

// Support tickets: users ask the platform's administrators for help and the
// team answers in the same thread. Only an administrator changes a ticket's
// status; messages never do. Two flags tell each side what is new:
//   awaitingStaff - the user wrote and no administrator has acted yet.
//   unreadByUser  - the team replied or changed the status since the user last looked.

export const TICKET_CATEGORIES = ['ACCOUNT', 'PLAN', 'OPPORTUNITIES', 'REPORTS', 'TECHNICAL', 'GUIDANCE', 'OTHER'];
export const TICKET_STATUSES = ['NEW', 'IN_PROGRESS', 'WAITING_USER', 'RESOLVED', 'CLOSED'];
export const TICKET_PRIORITIES = ['NORMAL', 'HIGH'];
// Tickets still being worked on; resolved and closed ones free a slot.
export const OPEN_STATUSES = ['NEW', 'IN_PROGRESS', 'WAITING_USER'];
// One account cannot flood the queue: unresolved tickets per user, and entries per ticket.
export const MAX_OPEN_TICKETS = 5;
export const MAX_MESSAGES = 200;
const PREVIEW_LENGTH = 160;

const messageBody = z.string().trim().min(2).max(5000);
const createSchema = z.strictObject({
  subject: z.string().trim().min(3).max(150),
  category: z.enum(TICKET_CATEGORIES),
  body: z.string().trim().min(10).max(5000),
});
const messageSchema = z.strictObject({ body: messageBody });

const ticketId = (req) => {
  const id = Number(req.params.id);
  // Anything that is not a plain positive id is treated as a ticket that does not exist.
  if (!Number.isSafeInteger(id) || id <= 0) throw notFound('Ticket');
  return id;
};

// Writes are throttled per account (not per IP), after authentication.
const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `user:${req.user.id}`,
  // Same JSON shape as every other API error.
  message: { error: 'Too many requests' },
  skip: () => process.env.NODE_ENV === 'test',
});

const assertRoom = async (db, id) => {
  if ((await db.ticketMessage.count({ where: { ticketId: id } })) >= MAX_MESSAGES) {
    throw new HttpError(409, 'Ticket has reached its message limit');
  }
};

// The latest conversation message, shortened for lists.
const conversation = { kind: 'MESSAGE' };
const lastMessage = { where: conversation, orderBy: { id: 'desc' }, take: 1, select: { body: true, fromStaff: true, createdAt: true } };
const withPreview = ({ messages, ...ticket }) => {
  const [last] = messages;
  return { ...ticket, lastMessage: last ? { ...last, body: last.body.slice(0, PREVIEW_LENGTH) } : null };
};

// ---------- The user's own tickets ----------

export const ticketRoutes = Router();
// Admins answer tickets; they do not open them.
ticketRoutes.use(authenticate, requireRole('STUDENT', 'COMPANY', 'SUPERVISOR'));

// What the user may see: never the priority, the internal notes or which admin wrote.
const ownFields = { id: true, subject: true, category: true, status: true, unreadByUser: true, lastActivityAt: true, createdAt: true, closedAt: true };
const ownSummary = { ...ownFields, _count: { select: { messages: { where: conversation } } }, messages: lastMessage };
const ownThread = {
  ...ownFields,
  messages: {
    where: { kind: { in: ['MESSAGE', 'STATUS'] } },
    orderBy: { id: 'asc' },
    select: { id: true, kind: true, status: true, body: true, fromStaff: true, createdAt: true },
  },
};

const loadOwn = async (req, select = ownThread) => {
  const ticket = await prisma.ticket.findFirst({ where: { id: ticketId(req), authorId: req.user.id }, select });
  // Someone else's ticket answers exactly like a missing one.
  if (!ticket) throw notFound('Ticket');
  return ticket;
};

ticketRoutes.get('/', async (req, res) => {
  const tickets = await prisma.ticket.findMany({ where: { authorId: req.user.id }, select: ownSummary, orderBy: { lastActivityAt: 'desc' } });
  res.json(tickets.map(withPreview));
});

ticketRoutes.post('/', writeLimiter, validate(createSchema), async (req, res) => {
  const open = await prisma.ticket.count({ where: { authorId: req.user.id, status: { in: OPEN_STATUSES } } });
  if (open >= MAX_OPEN_TICKETS) throw new HttpError(429, 'Too many open tickets');
  const { subject, category, body } = req.body;
  const ticket = await prisma.ticket.create({
    data: { authorId: req.user.id, subject, category, messages: { create: { authorId: req.user.id, fromStaff: false, body } } },
    select: ownThread,
  });
  res.status(201).json(ticket);
});

// Opening a ticket marks the team's updates as seen.
ticketRoutes.get('/:id', async (req, res) => {
  const ticket = await loadOwn(req);
  if (ticket.unreadByUser) {
    await prisma.ticket.updateMany({ where: { id: ticket.id, authorId: req.user.id }, data: { unreadByUser: false } });
    ticket.unreadByUser = false;
  }
  res.json(ticket);
});

// A follow-up flags the ticket for the team; the status stays theirs to change.
ticketRoutes.post('/:id/messages', writeLimiter, validate(messageSchema), async (req, res) => {
  const ticket = await loadOwn(req, { id: true, status: true });
  if (ticket.status === 'CLOSED') throw new HttpError(409, 'Ticket is closed');
  await assertRoom(prisma, ticket.id);
  const updated = await prisma.ticket.update({
    where: { id: ticket.id },
    data: {
      awaitingStaff: true,
      lastActivityAt: new Date(),
      messages: { create: { authorId: req.user.id, fromStaff: false, body: req.body.body } },
    },
    select: ownThread,
  });
  res.status(201).json(updated);
});

// ---------- The administrators' queue ----------

export const adminTicketRoutes = Router();
// Staff with the support permission (or full system access).
adminTicketRoutes.use(authenticate, requirePermission('SUPPORT'));

const author = { select: { id: true, name: true, email: true, role: true } };
const staffFields = { ...ownFields, priority: true, awaitingStaff: true, author };
const staffSummary = { ...staffFields, _count: { select: { messages: { where: conversation } } }, messages: lastMessage };
const staffThread = {
  ...staffFields,
  messages: {
    orderBy: { id: 'asc' },
    select: { id: true, kind: true, status: true, body: true, fromStaff: true, createdAt: true, author: { select: { id: true, name: true } } },
  },
};

const loadAny = async (db, req, select = staffThread) => {
  const ticket = await db.ticket.findUnique({ where: { id: ticketId(req) }, select });
  if (!ticket) throw notFound('Ticket');
  return ticket;
};

// Moves a ticket to a new status: logged in the thread, shown to the user as an
// update, and counts as the team acting on it.
const statusChange = (ticket, status, adminId) => {
  if (status === undefined || status === ticket.status) return {};
  return {
    status,
    closedAt: status === 'CLOSED' ? new Date() : null,
    messages: { create: { authorId: adminId, fromStaff: true, kind: 'STATUS', status, body: '' } },
  };
};

const listQuery = z.object({
  status: z.string().max(100).optional(),
  awaiting: z.enum(['true']).optional(),
});

adminTicketRoutes.get('/', validate(listQuery, 'query'), async (req, res) => {
  const statuses = req.validQuery.status?.split(',').filter((s) => TICKET_STATUSES.includes(s));
  const tickets = await prisma.ticket.findMany({
    where: {
      status: statuses?.length ? { in: statuses } : undefined,
      ...(req.validQuery.awaiting && { awaitingStaff: true, status: { not: 'CLOSED' } }),
    },
    select: staffSummary,
    orderBy: { lastActivityAt: 'desc' },
    take: 500,
  });
  res.json(tickets.map(withPreview));
});

// Tab counts for the queue.
adminTicketRoutes.get('/counts', async (_req, res) => {
  const [byStatus, awaiting] = await Promise.all([
    prisma.ticket.groupBy({ by: ['status'], _count: true }),
    prisma.ticket.count({ where: { awaitingStaff: true, status: { not: 'CLOSED' } } }),
  ]);
  res.json({ awaiting, statuses: Object.fromEntries(byStatus.map((s) => [s.status, s._count])) });
});

adminTicketRoutes.get('/:id', async (req, res) => {
  res.json(await loadAny(prisma, req));
});

// A reply, optionally with the status the ticket moves to (e.g. "waiting on you" or "resolved").
adminTicketRoutes.post(
  '/:id/messages',
  writeLimiter,
  validate(messageSchema.extend({ status: z.enum(TICKET_STATUSES).optional() })),
  async (req, res) => {
    const updated = await prisma.$transaction(async (tx) => {
      const ticket = await loadAny(tx, req, { id: true, status: true });
      // A closed ticket is reopened explicitly before anyone writes in it again.
      if (ticket.status === 'CLOSED') throw new HttpError(409, 'Ticket is closed');
      await assertRoom(tx, ticket.id);
      await tx.ticketMessage.create({ data: { ticketId: ticket.id, authorId: req.user.id, fromStaff: true, body: req.body.body } });
      return tx.ticket.update({
        where: { id: ticket.id },
        data: { awaitingStaff: false, unreadByUser: true, lastActivityAt: new Date(), ...statusChange(ticket, req.body.status, req.user.id) },
        select: staffThread,
      });
    });
    res.status(201).json(updated);
  },
);

// Internal notes: for the team only, and they change nothing for the user.
adminTicketRoutes.post('/:id/notes', writeLimiter, validate(messageSchema), async (req, res) => {
  const ticket = await loadAny(prisma, req, { id: true });
  await assertRoom(prisma, ticket.id);
  await prisma.ticketMessage.create({ data: { ticketId: ticket.id, authorId: req.user.id, fromStaff: true, kind: 'NOTE', body: req.body.body } });
  res.status(201).json(await loadAny(prisma, req));
});

const updateSchema = z
  .strictObject({ status: z.enum(TICKET_STATUSES).optional(), priority: z.enum(TICKET_PRIORITIES).optional() })
  .refine((v) => v.status !== undefined || v.priority !== undefined, 'Nothing to update');

adminTicketRoutes.patch('/:id', validate(updateSchema), async (req, res) => {
  const updated = await prisma.$transaction(async (tx) => {
    const ticket = await loadAny(tx, req, { id: true, status: true });
    const change = statusChange(ticket, req.body.status, req.user.id);
    if (change.messages) await assertRoom(tx, ticket.id);
    return tx.ticket.update({
      where: { id: ticket.id },
      data: {
        priority: req.body.priority,
        ...change,
        ...(change.messages && { awaitingStaff: false, unreadByUser: true, lastActivityAt: new Date() }),
      },
      select: staffThread,
    });
  });
  res.json(updated);
});
