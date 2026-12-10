import { passwordProblems } from '../src/lib/password.js';
import { api, auth, createStaff, prisma, resetDb, sessionOf } from './setup.js';

const login = async (email, password) => sessionOf(await api().post('/api/auth/login').send({ email, password }));

// Adds a staff member and signs them in with their own password, as they would on day one.
const addStaff = async (admin, email, permissions, password = 'Desk-Shift-2468') => {
  const created = await api().post('/api/admin/staff').set(auth(admin)).send({ name: `Staff ${email}`, email, permissions });
  const temp = await login(email, created.body.temporaryPassword);
  const changed = await api().post('/api/auth/password').set(auth(temp)).send({ currentPassword: created.body.temporaryPassword, newPassword: password });
  return { id: created.body.staff.id, session: sessionOf(changed) };
};

const company = (name, reviewStatus = 'PENDING') => prisma.company.create({ data: { name, city: 'Riyadh', sector: 'IT', reviewStatus, verified: reviewStatus === 'APPROVED' } });

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe('staff and permissions', () => {
  test('a new staff member gets a temporary password that must be replaced before anything else', async () => {
    const admin = await createStaff('ADMIN', 'admin@example.com');
    const created = await api().post('/api/admin/staff').set(auth(admin)).send({ name: 'Huda', email: 'huda@example.com', permissions: ['SUPPORT'] });
    expect(created.status).toBe(201);
    expect(created.body.staff).toMatchObject({ email: 'huda@example.com', adminPermissions: ['SUPPORT'], mustChangePassword: true });
    expect(created.body.staff.passwordHash).toBeUndefined();
    const temp = created.body.temporaryPassword;
    expect(passwordProblems(temp)).toEqual([]);
    // Only its hash is stored.
    expect((await prisma.user.findUnique({ where: { email: 'huda@example.com' } })).passwordHash).not.toContain(temp);

    const session = await login('huda@example.com', temp);
    expect((await api().get('/api/auth/me').set(auth(session))).body).toMatchObject({ mustChangePassword: true, adminPermissions: ['SUPPORT'] });
    for (const path of ['/api/admin/tickets', '/api/admin/stats', '/api/tickets']) {
      const res = await api().get(path).set(auth(session));
      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Password change required');
    }

    // Wrong current password, the same password again, or a weak one are refused.
    const change = (body) => api().post('/api/auth/password').set(auth(session)).send(body);
    expect((await change({ currentPassword: 'nope', newPassword: 'Desk-Shift-2468' })).status).toBe(400);
    expect((await change({ currentPassword: temp, newPassword: temp })).status).toBe(400);
    expect((await change({ currentPassword: temp, newPassword: 'password123' })).status).toBe(400);
    expect((await change({ currentPassword: temp, newPassword: 'Desk-Shift-2468', mustChangePassword: false })).status).toBe(400);

    const changed = await change({ currentPassword: temp, newPassword: 'Desk-Shift-2468' });
    expect(changed.status).toBe(200);
    expect(changed.body.user.mustChangePassword).toBe(false);
    // The new session works; the one opened with the temporary password does not.
    expect((await api().get('/api/admin/tickets').set(auth(sessionOf(changed)))).status).toBe(200);
    // Even within the same second.
    expect((await api().get('/api/auth/me').set(auth(session))).status).toBe(401);
  });

  test('each permission opens only its own area, and the server checks it on every request', async () => {
    const admin = await createStaff('ADMIN', 'admin@example.com');
    const support = await addStaff(admin, 'support@example.com', ['SUPPORT']);
    const reviewer = await addStaff(admin, 'reviewer@example.com', ['COMPANIES']);
    const pending = await company('New Co');

    // Support: tickets only.
    expect((await api().get('/api/admin/tickets').set(auth(support.session))).status).toBe(200);
    for (const [method, path] of [['get', '/api/admin/companies'], ['get', '/api/admin/users'], ['get', '/api/admin/staff'], ['get', '/api/admin/audit'], ['get', '/api/admin/placements'], ['get', '/api/admin/opportunities'], ['patch', `/api/admin/companies/${pending.id}/review`]]) {
      expect((await api()[method](path).set(auth(support.session)).send({ status: 'APPROVED' })).status).toBe(403);
    }
    expect(Object.keys((await api().get('/api/admin/stats').set(auth(support.session))).body)).toEqual(['openTickets']);

    // Company reviewers: requests and the directory, but not deleting a company.
    expect((await api().get('/api/admin/companies?status=PENDING').set(auth(reviewer.session))).body).toHaveLength(1);
    expect((await api().patch(`/api/admin/companies/${pending.id}/review`).set(auth(reviewer.session)).send({ status: 'APPROVED' })).status).toBe(200);
    expect((await api().delete(`/api/admin/companies/${pending.id}`).set(auth(reviewer.session))).status).toBe(403);
    for (const path of ['/api/admin/tickets', '/api/admin/users', '/api/admin/staff', '/api/admin/audit']) {
      expect((await api().get(path).set(auth(reviewer.session))).status).toBe(403);
    }
    expect(Object.keys((await api().get('/api/admin/stats').set(auth(reviewer.session))).body).sort()).toEqual(['companies', 'pendingCompanies']);

    // Changes apply to the open session immediately.
    await api().patch(`/api/admin/staff/${support.id}`).set(auth(admin)).send({ permissions: ['COMPANIES'] });
    expect((await api().get('/api/admin/tickets').set(auth(support.session))).status).toBe(403);
    expect((await api().get('/api/admin/companies').set(auth(support.session))).status).toBe(200);
    await api().patch(`/api/admin/staff/${support.id}`).set(auth(admin)).send({ isActive: false });
    expect((await api().get('/api/admin/companies').set(auth(support.session))).status).toBe(403);

    // A full system administrator reaches everything.
    expect((await api().get('/api/admin/stats').set(auth(admin))).body).toHaveProperty('students');
    expect((await api().get('/api/admin/tickets').set(auth(admin))).status).toBe(200);
  });

  test('staff cannot change their own access, and only system administrators manage staff', async () => {
    const admin = await createStaff('ADMIN', 'admin@example.com');
    const adminId = (await prisma.user.findUnique({ where: { email: 'admin@example.com' } })).id;
    const second = await addStaff(admin, 'second@example.com', ['SYSTEM']);
    const reviewer = await addStaff(admin, 'reviewer@example.com', ['COMPANIES']);

    expect((await api().patch(`/api/admin/staff/${adminId}`).set(auth(admin)).send({ permissions: ['SUPPORT'] })).status).toBe(409);
    expect((await api().patch(`/api/admin/staff/${adminId}`).set(auth(admin)).send({ isActive: false })).status).toBe(409);
    expect((await api().post(`/api/admin/staff/${adminId}/reset-password`).set(auth(admin))).status).toBe(409);
    // A reviewer cannot grant themselves more, nor add staff.
    expect((await api().patch(`/api/admin/staff/${reviewer.id}`).set(auth(reviewer.session)).send({ permissions: ['SYSTEM'] })).status).toBe(403);
    expect((await api().post('/api/admin/staff').set(auth(reviewer.session)).send({ name: 'Me Too', email: 'x@example.com', permissions: ['SYSTEM'] })).status).toBe(403);

    // Another system administrator can change them.
    const demoted = await api().patch(`/api/admin/staff/${adminId}`).set(auth(second.session)).send({ permissions: ['SUPPORT', 'SUPPORT'] });
    expect(demoted.body.adminPermissions).toEqual(['SUPPORT']);
    // Now `second` is the only active system administrator: nobody can remove that.
    const secondUser = await prisma.user.findUnique({ where: { email: 'second@example.com' } });
    expect((await api().delete(`/api/admin/users/${secondUser.id}`).set(auth(second.session))).status).toBe(409);
    expect(await prisma.user.count({ where: { role: 'ADMIN', adminPermissions: { has: 'SYSTEM' } } })).toBe(1);

    // Input is strict.
    const post = (body) => api().post('/api/admin/staff').set(auth(second.session)).send({ name: 'New', email: 'new@example.com', ...body });
    expect((await post({ permissions: [] })).status).toBe(400);
    expect((await post({ permissions: ['ROOT'] })).status).toBe(400);
    expect((await post({ permissions: ['SUPPORT'], role: 'STUDENT' })).status).toBe(400);
    expect((await post({ permissions: ['SUPPORT'], password: 'Chosen-Pass-123' })).status).toBe(400);
    expect((await post({ permissions: ['SUPPORT'], email: 'reviewer@example.com' })).status).toBe(409);
    expect((await api().patch(`/api/admin/staff/${(await prisma.user.findFirst({ where: { role: 'ADMIN', email: 'reviewer@example.com' } })).id}`).set(auth(second.session)).send({ role: 'STUDENT' })).status).toBe(400);
  });

  test('placements, acceptance letters and reports are for system administrators only, wherever they are reached', async () => {
    const admin = await createStaff('ADMIN', 'admin@example.com');
    const support = await addStaff(admin, 'support@example.com', ['SUPPORT']);
    const reviewer = await addStaff(admin, 'reviewer@example.com', ['COMPANIES']);
    const user = await prisma.user.create({ data: { name: 'Stu', email: 'stu@example.com', role: 'STUDENT', passwordHash: 'x', student: { create: { universityId: '9', university: 'U', major: 'CS' } } }, include: { student: true } });
    const listed = await company('Listed Co', 'APPROVED');
    const placement = await prisma.placement.create({
      data: { studentId: user.student.id, companyId: listed.id, startDate: new Date(), endDate: new Date(Date.now() + 90 * 864e5), source: 'STUDENT', verification: 'PENDING', letter: { create: { data: Buffer.from('%PDF-1.4'), mimeType: 'application/pdf', size: 8 } } },
    });
    const report = await prisma.report.create({ data: { placementId: placement.id, type: 'WEEKLY', weekNo: 1, tasks: 'Met the team and set up tools.', hours: 20, skills: 'Git' } });

    for (const staff of [support, reviewer]) {
      const as = (method, path, body) => api()[method](path).set(auth(staff.session)).send(body);
      expect((await as('get', '/api/placements')).status).toBe(403);
      expect((await as('get', `/api/placements/${placement.id}`)).status).toBe(403);
      expect((await as('get', `/api/placements/${placement.id}/letter`)).status).toBe(403);
      expect((await as('get', `/api/placements/${placement.id}/reports`)).status).toBe(403);
      expect((await as('patch', `/api/reports/${report.id}/review`, { status: 'APPROVED' })).status).toBe(403);
      expect((await as('patch', `/api/placements/${placement.id}/complete`)).status).toBe(403);
    }
    expect((await prisma.report.findUnique({ where: { id: report.id } })).status).toBe('SUBMITTED');

    // A system administrator keeps full access.
    expect((await api().get('/api/placements').set(auth(admin))).body).toHaveLength(1);
    expect((await api().get(`/api/placements/${placement.id}/letter`).set(auth(admin))).status).toBe(200);
    expect((await api().patch(`/api/reports/${report.id}/review`).set(auth(admin)).send({ status: 'APPROVED' })).status).toBe(200);
  });

  test('a password reset ends the old sessions; sensitive operations are logged', async () => {
    const admin = await createStaff('ADMIN', 'admin@example.com');
    const support = await addStaff(admin, 'support@example.com', ['SUPPORT']);
    const pending = await company('New Co');
    await api().patch(`/api/admin/companies/${pending.id}/review`).set(auth(admin)).send({ status: 'APPROVED' });

    const reset = await api().post(`/api/admin/staff/${support.id}/reset-password`).set(auth(admin));
    expect(passwordProblems(reset.body.temporaryPassword)).toEqual([]);
    expect((await api().get('/api/admin/tickets').set(auth(support.session))).status).toBe(401);
    const again = await login('support@example.com', reset.body.temporaryPassword);
    expect((await api().get('/api/admin/tickets').set(auth(again))).body.error).toBe('Password change required');

    const log = (await api().get('/api/admin/audit').set(auth(admin))).body;
    expect(log.map((e) => e.action)).toEqual(['staff.password_reset', 'company.review', 'password.changed', 'staff.created']);
    expect(log[0]).toMatchObject({ actorName: 'ADMIN', targetType: 'user', targetId: support.id });
    expect(log[1].summary).toContain('New Co');
  });
});
