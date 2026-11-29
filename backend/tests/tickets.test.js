import { MAX_OPEN_TICKETS } from '../src/routes/tickets.js';
import { api, auth, createStaff, prisma, rawApi, resetDb, sessionOf } from './setup.js';

const student = {
  name: 'Noura',
  email: 'noura@example.com',
  password: 'Coop-Train-2026',
  universityId: '441000123',
  university: 'KSU',
  major: 'Computer Science',
  degree: 'BACHELOR',
};

const ticket = { subject: 'Cannot upload my report', category: 'REPORTS', body: 'The upload button does nothing when I click it.' };

const register = async (overrides = {}) => sessionOf(await api().post('/api/auth/register/student').send({ ...student, ...overrides }));
const open = async (s, body = ticket) => (await api().post('/api/tickets').set(auth(s)).send(body)).body.id;

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe('support tickets', () => {
  test('only the admin moves a ticket through its statuses; messages never do', async () => {
    const admin = await createStaff('ADMIN', 'admin@example.com');
    const s = await register();

    const created = await api().post('/api/tickets').set(auth(s)).send(ticket);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ subject: ticket.subject, status: 'NEW', unreadByUser: false, messages: [{ kind: 'MESSAGE', body: ticket.body, fromStaff: false }] });
    const id = created.body.id;

    // It needs action from the team.
    expect((await api().get('/api/admin/stats').set(auth(admin))).body.openTickets).toBe(1);
    const queue = await api().get('/api/admin/tickets?awaiting=true').set(auth(admin));
    expect(queue.body).toHaveLength(1);
    expect(queue.body[0]).toMatchObject({ status: 'NEW', awaitingStaff: true, priority: 'NORMAL', author: { name: 'Noura', email: student.email, role: 'STUDENT' } });
    expect(queue.body[0].lastMessage).toMatchObject({ body: ticket.body, fromStaff: false });

    // A reply alone keeps the status, hands the update to the user, and clears the queue.
    const answered = await api().post(`/api/admin/tickets/${id}/messages`).set(auth(admin)).send({ body: 'Which browser are you using?' });
    expect(answered.status).toBe(201);
    expect(answered.body).toMatchObject({ status: 'NEW', awaitingStaff: false, unreadByUser: true });
    expect(answered.body.messages.at(-1)).toMatchObject({ kind: 'MESSAGE', fromStaff: true, author: { name: 'ADMIN' } });
    expect((await api().get('/api/admin/tickets/counts').set(auth(admin))).body).toEqual({ awaiting: 0, statuses: { NEW: 1 } });

    // The admin can reply and set the status in one step; the change is logged in the thread.
    const asked = await api().post(`/api/admin/tickets/${id}/messages`).set(auth(admin)).send({ body: 'Please send a screenshot.', status: 'WAITING_USER' });
    expect(asked.body.status).toBe('WAITING_USER');
    expect(asked.body.messages.slice(-2).map((m) => m.kind)).toEqual(['MESSAGE', 'STATUS']);

    // The user sees a new update; opening the ticket marks it seen.
    expect((await api().get('/api/tickets').set(auth(s))).body[0]).toMatchObject({ status: 'WAITING_USER', unreadByUser: true, lastMessage: { fromStaff: true } });
    const mine = await api().get(`/api/tickets/${id}`).set(auth(s));
    expect(mine.body.unreadByUser).toBe(false);
    expect(mine.body.messages.at(-1)).toEqual({ id: expect.any(Number), kind: 'STATUS', status: 'WAITING_USER', body: '', fromStaff: true, createdAt: expect.any(String) });
    expect((await api().get('/api/tickets').set(auth(s))).body[0].unreadByUser).toBe(false);

    // The user's follow-up does not change the status, but puts it back in the queue.
    const followUp = await api().post(`/api/tickets/${id}/messages`).set(auth(s)).send({ body: 'Attached the details you asked for.' });
    expect(followUp.body.status).toBe('WAITING_USER');
    expect((await api().get(`/api/admin/tickets/${id}`).set(auth(admin))).body.awaitingStaff).toBe(true);

    // Changing the status counts as acting on it.
    const resolved = await api().patch(`/api/admin/tickets/${id}`).set(auth(admin)).send({ status: 'RESOLVED' });
    expect(resolved.body).toMatchObject({ status: 'RESOLVED', awaitingStaff: false, unreadByUser: true, closedAt: null });
    // Setting the same status again logs nothing.
    const entries = resolved.body.messages.length;
    expect((await api().patch(`/api/admin/tickets/${id}`).set(auth(admin)).send({ status: 'RESOLVED' })).body.messages).toHaveLength(entries);

    // A resolved ticket still takes a follow-up; a closed one takes nothing until reopened.
    expect((await api().post(`/api/tickets/${id}/messages`).set(auth(s)).send({ body: 'It happened again.' })).status).toBe(201);
    const closed = await api().patch(`/api/admin/tickets/${id}`).set(auth(admin)).send({ status: 'CLOSED' });
    expect(closed.body.closedAt).toEqual(expect.any(String));
    expect((await api().post(`/api/tickets/${id}/messages`).set(auth(s)).send({ body: 'One more thing' })).status).toBe(409);
    expect((await api().post(`/api/admin/tickets/${id}/messages`).set(auth(admin)).send({ body: 'Reply' })).status).toBe(409);
    const reopened = await api().patch(`/api/admin/tickets/${id}`).set(auth(admin)).send({ status: 'IN_PROGRESS' });
    expect(reopened.body).toMatchObject({ status: 'IN_PROGRESS', closedAt: null });
  });

  test('internal notes and the priority stay with the team', async () => {
    const admin = await createStaff('ADMIN', 'admin@example.com');
    const s = await register();
    const id = await open(s);

    const noted = await api().post(`/api/admin/tickets/${id}/notes`).set(auth(admin)).send({ body: 'Known upload bug, fix ships Sunday.' });
    expect(noted.status).toBe(201);
    expect(noted.body.messages.at(-1)).toMatchObject({ kind: 'NOTE', body: 'Known upload bug, fix ships Sunday.' });
    // A note is not an answer: the ticket still needs action, and the user gets no update.
    expect(noted.body).toMatchObject({ awaitingStaff: true, unreadByUser: false });

    const urgent = await api().patch(`/api/admin/tickets/${id}`).set(auth(admin)).send({ priority: 'HIGH' });
    expect(urgent.body).toMatchObject({ priority: 'HIGH', status: 'NEW' });

    const mine = await api().get(`/api/tickets/${id}`).set(auth(s));
    expect(mine.body.messages).toHaveLength(1);
    expect(JSON.stringify(mine.body)).not.toContain('Known upload bug');
    expect(mine.body.priority).toBeUndefined();
    expect(mine.body.awaitingStaff).toBeUndefined();
    const [summary] = (await api().get('/api/tickets').set(auth(s))).body;
    expect(summary._count.messages).toBe(1);
    expect(summary.priority).toBeUndefined();

    // The admin's identity is not shown to the user.
    await api().post(`/api/admin/tickets/${id}/messages`).set(auth(admin)).send({ body: 'Fixed now.' });
    expect((await api().get(`/api/tickets/${id}`).set(auth(s))).body.messages.every((m) => m.author === undefined)).toBe(true);
  });

  test('tickets are private to their author and the admins', async () => {
    const admin = await createStaff('ADMIN', 'admin@example.com');
    const owner = await register();
    const other = await register({ email: 'other@example.com', universityId: '441000999' });
    const id = await open(owner);

    // Another user cannot read or reply to it, and cannot tell it exists.
    expect((await api().get(`/api/tickets/${id}`).set(auth(other))).status).toBe(404);
    expect((await api().post(`/api/tickets/${id}/messages`).set(auth(other)).send({ body: 'Hijack' })).status).toBe(404);
    expect((await api().get('/api/tickets').set(auth(other))).body).toEqual([]);
    expect((await api().get('/api/tickets/999999').set(auth(other))).status).toBe(404);
    expect((await api().get('/api/tickets/abc').set(auth(other))).status).toBe(404);

    // Users cannot change a status, write notes, or reach the admin queue; admins do not open tickets.
    expect((await api().patch(`/api/tickets/${id}`).set(auth(owner)).send({ status: 'CLOSED' })).status).toBe(404);
    expect((await api().patch(`/api/tickets/${id}/close`).set(auth(owner))).status).toBe(404);
    expect((await api().get('/api/admin/tickets').set(auth(owner))).status).toBe(403);
    expect((await api().get('/api/admin/tickets/counts').set(auth(owner))).status).toBe(403);
    expect((await api().get(`/api/admin/tickets/${id}`).set(auth(owner))).status).toBe(403);
    expect((await api().patch(`/api/admin/tickets/${id}`).set(auth(owner)).send({ status: 'RESOLVED' })).status).toBe(403);
    expect((await api().post(`/api/admin/tickets/${id}/notes`).set(auth(owner)).send({ body: 'I am staff' })).status).toBe(403);
    expect((await api().post(`/api/admin/tickets/${id}/messages`).set(auth(owner)).send({ body: 'I am staff' })).status).toBe(403);
    expect((await api().post('/api/tickets').set(auth(admin)).send(ticket)).status).toBe(403);
    expect((await api().get('/api/tickets')).status).toBe(401);

    // Cross-site writes are refused even with a valid session.
    expect((await rawApi().post('/api/tickets').set(auth(owner)).set('Origin', 'https://evil.example').send(ticket)).status).toBe(403);
    expect((await rawApi().patch(`/api/admin/tickets/${id}`).set(auth(admin)).set('Origin', 'https://evil.example').send({ status: 'CLOSED' })).status).toBe(403);
    expect(await prisma.ticketMessage.count()).toBe(1);
    expect((await prisma.ticket.findUnique({ where: { id } })).status).toBe('NEW');
  });

  test('input is validated and the client cannot set server-owned fields', async () => {
    const admin = await createStaff('ADMIN', 'admin@example.com');
    const s = await register();
    for (const extra of [{ status: 'CLOSED' }, { authorId: 1 }, { priority: 'HIGH' }, { category: 'URGENT' }, { subject: 'x' }, { body: 'short' }, { body: 'x'.repeat(5001) }]) {
      expect((await api().post('/api/tickets').set(auth(s)).send({ ...ticket, ...extra })).status).toBe(400);
    }

    const id = await open(s);
    for (const body of [{ body: 'ok', fromStaff: true }, { body: 'ok', kind: 'NOTE' }, { body: 'ok', status: 'RESOLVED' }, { body: '   ' }]) {
      expect((await api().post(`/api/tickets/${id}/messages`).set(auth(s)).send(body)).status).toBe(400);
    }
    expect((await api().get(`/api/tickets/${id}`).set(auth(s))).body.status).toBe('NEW');

    // The admin's updates are checked too.
    expect((await api().patch(`/api/admin/tickets/${id}`).set(auth(admin)).send({})).status).toBe(400);
    expect((await api().patch(`/api/admin/tickets/${id}`).set(auth(admin)).send({ status: 'OPEN' })).status).toBe(400);
    expect((await api().patch(`/api/admin/tickets/${id}`).set(auth(admin)).send({ priority: 'URGENT' })).status).toBe(400);
    expect((await api().patch(`/api/admin/tickets/${id}`).set(auth(admin)).send({ status: 'RESOLVED', authorId: 1 })).status).toBe(400);
    expect((await api().post(`/api/admin/tickets/${id}/messages`).set(auth(admin)).send({ body: 'ok', fromStaff: false })).status).toBe(400);
    expect((await api().patch('/api/admin/tickets/999999').set(auth(admin)).send({ status: 'RESOLVED' })).status).toBe(404);

    // Markup is stored as plain text; the UI renders it as text, never as HTML.
    const xss = '<img src=x onerror=alert(1)>';
    const reply = await api().post(`/api/tickets/${id}/messages`).set(auth(s)).send({ body: xss });
    expect(reply.body.messages.at(-1).body).toBe(xss);
  });

  test('a user cannot keep more than the allowed number of tickets open', async () => {
    const admin = await createStaff('ADMIN', 'admin@example.com');
    const s = await register();
    for (let i = 0; i < MAX_OPEN_TICKETS; i += 1) {
      expect((await api().post('/api/tickets').set(auth(s)).send({ ...ticket, subject: `Problem ${i}` })).status).toBe(201);
    }
    expect((await api().post('/api/tickets').set(auth(s)).send(ticket)).status).toBe(429);

    // Once the team resolves one, a slot is free.
    const [first] = (await api().get('/api/tickets').set(auth(s))).body;
    await api().patch(`/api/admin/tickets/${first.id}`).set(auth(admin)).send({ status: 'RESOLVED' });
    expect((await api().post('/api/tickets').set(auth(s)).send(ticket)).status).toBe(201);
  });

  test('deleting an account removes its tickets and their messages', async () => {
    const admin = await createStaff('ADMIN', 'admin@example.com');
    const s = await register();
    const id = await open(s);
    await api().post(`/api/admin/tickets/${id}/messages`).set(auth(admin)).send({ body: 'Answer', status: 'RESOLVED' });
    await api().post(`/api/admin/tickets/${id}/notes`).set(auth(admin)).send({ body: 'Internal' });
    const studentId = (await prisma.user.findUnique({ where: { email: student.email } })).id;
    expect((await api().delete(`/api/admin/users/${studentId}`).set(auth(admin))).status).toBe(204);
    expect(await prisma.ticket.count()).toBe(0);
    expect(await prisma.ticketMessage.count()).toBe(0);
  });
});
