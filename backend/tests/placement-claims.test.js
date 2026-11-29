import bcrypt from 'bcryptjs';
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

const DAY = 24 * 60 * 60 * 1000;
const iso = (days) => new Date(Date.now() + days * DAY).toISOString().slice(0, 10);
const pdf = Buffer.from('%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF').toString('base64');
const png = `data:image/png;base64,${Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]).toString('base64')}`;
const report = { type: 'WEEKLY', weekNo: 1, tasks: 'Set up the dev environment and met the team.', hours: 30, skills: 'Git, onboarding' };

const register = async (overrides = {}) => sessionOf(await api().post('/api/auth/register/student').send({ ...student, ...overrides }));

// A directory company with its own account (as if it had registered and been approved).
const companyWithAccount = async (email = 'hr@acme.example') => {
  const user = await prisma.user.create({
    data: { name: 'Acme HR', email, role: 'COMPANY', passwordHash: await bcrypt.hash('Password123', 4), company: { create: { name: 'Acme', city: 'Riyadh', sector: 'IT', verified: true, reviewStatus: 'APPROVED' } } },
    include: { company: true },
  });
  const session = sessionOf(await api().post('/api/auth/login').send({ email, password: 'Password123' }));
  return { company: user.company, session };
};

const claim = (companyId, overrides = {}) => ({ companyId, title: 'Data analyst trainee', startDate: iso(-7), endDate: iso(150), letter: pdf, ...overrides });

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe('a student reports their own acceptance', () => {
  test('the training starts at once; the company sees the student only after the admin verifies', async () => {
    const admin = await createStaff('ADMIN', 'admin@example.com');
    const { company, session: companySession } = await companyWithAccount();
    const s = await register();

    const created = await api().post('/api/placements/claim').set(auth(s)).send(claim(company.id));
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ source: 'STUDENT', verification: 'PENDING', status: 'ACTIVE', title: 'Data analyst trainee', company: { name: 'Acme' }, letter: { mimeType: 'application/pdf' } });
    expect(created.body.letter.data).toBeUndefined();
    const id = created.body.id;

    // The student can work right away.
    expect((await api().post(`/api/placements/${id}/reports`).set(auth(s)).send(report)).status).toBe(201);

    // The company does not see an unverified report; the admin queue does.
    expect((await api().get('/api/placements').set(auth(companySession))).body).toEqual([]);
    expect((await api().get(`/api/placements/${id}`).set(auth(companySession))).status).toBe(404);
    expect((await api().get('/api/admin/stats').set(auth(admin))).body.pendingPlacements).toBe(1);

    const verified = await api().patch(`/api/admin/placements/${id}/verification`).set(auth(admin)).send({ status: 'VERIFIED' });
    expect(verified.status).toBe(200);
    expect(verified.body).toMatchObject({ verification: 'VERIFIED', reviewNote: null });
    expect((await api().get('/api/placements').set(auth(companySession))).body).toHaveLength(1);
    expect((await api().get('/api/admin/stats').set(auth(admin))).body.pendingPlacements).toBe(0);
  });

  test('an unlisted company is added for review, not to the student directory', async () => {
    const admin = await createStaff('ADMIN', 'admin@example.com');
    const s = await register();
    const res = await api().post('/api/placements/claim').set(auth(s)).send(claim(undefined, { companyName: 'Small Studio', companyCity: 'Jeddah' }));
    expect(res.status).toBe(201);

    const added = await prisma.company.findFirst({ where: { name: 'Small Studio' }, include: { notes: true } });
    expect(added).toMatchObject({ city: 'Jeddah', verified: false, reviewStatus: 'PENDING', accredited: false });
    expect(added.notes[0].body).toContain('Noura');
    expect((await api().get('/api/companies').set(auth(s))).body.find((c) => c.name === 'Small Studio')).toBeUndefined();
    expect((await api().get('/api/admin/companies?status=PENDING').set(auth(admin))).body.map((c) => c.name)).toContain('Small Studio');

    // The same name (any case) reuses the entry instead of adding another.
    await api().patch(`/api/admin/placements/${res.body.id}/verification`).set(auth(admin)).send({ status: 'REJECTED', note: 'Wrong company name on the letter.' });
    await api().put(`/api/placements/${res.body.id}/claim`).set(auth(s)).send(claim(undefined, { companyName: 'small studio', companyCity: 'Jeddah', letter: undefined }));
    expect(await prisma.company.count({ where: { name: { equals: 'Small Studio', mode: 'insensitive' } } })).toBe(1);
  });

  test('a rejection pauses the training until the student corrects and resubmits', async () => {
    const admin = await createStaff('ADMIN', 'admin@example.com');
    const { company } = await companyWithAccount();
    const s = await register();
    const id = (await api().post('/api/placements/claim').set(auth(s)).send(claim(company.id))).body.id;

    // A rejection needs a reason, which the student sees.
    expect((await api().patch(`/api/admin/placements/${id}/verification`).set(auth(admin)).send({ status: 'REJECTED' })).status).toBe(400);
    const rejected = await api().patch(`/api/admin/placements/${id}/verification`).set(auth(admin)).send({ status: 'REJECTED', note: 'The letter is not signed.' });
    expect(rejected.body).toMatchObject({ verification: 'REJECTED', reviewNote: 'The letter is not signed.' });
    expect((await api().get('/api/placements').set(auth(s))).body[0]).toMatchObject({ verification: 'REJECTED', reviewNote: 'The letter is not signed.' });
    expect((await api().post(`/api/placements/${id}/reports`).set(auth(s)).send(report)).status).toBe(409);

    // Correcting it sends it back to the queue, keeping or replacing the letter.
    const fixed = await api().put(`/api/placements/${id}/claim`).set(auth(s)).send(claim(company.id, { letter: png }));
    expect(fixed.status).toBe(200);
    expect(fixed.body).toMatchObject({ verification: 'PENDING', reviewNote: null, letter: { mimeType: 'image/png' } });
    expect((await api().post(`/api/placements/${id}/reports`).set(auth(s)).send(report)).status).toBe(201);

    // Once verified, the student cannot change it.
    await api().patch(`/api/admin/placements/${id}/verification`).set(auth(admin)).send({ status: 'VERIFIED' });
    expect((await api().put(`/api/placements/${id}/claim`).set(auth(s)).send(claim(company.id, { letter: undefined }))).status).toBe(409);
  });

  test('one live placement per student, whichever way it was created', async () => {
    const admin = await createStaff('ADMIN', 'admin@example.com');
    const { company } = await companyWithAccount();
    const s = await register();
    const id = (await api().post('/api/placements/claim').set(auth(s)).send(claim(company.id))).body.id;
    expect((await api().post('/api/placements/claim').set(auth(s)).send(claim(company.id))).status).toBe(409);
    const studentId = (await prisma.student.findFirst()).id;
    const adminRecord = { studentId, companyId: company.id, title: 'Trainee', startDate: iso(0), endDate: iso(100) };
    expect((await api().post('/api/admin/placements').set(auth(admin)).send(adminRecord)).status).toBe(409);

    // A rejected report no longer blocks a new one, nor applying through the platform.
    await api().patch(`/api/admin/placements/${id}/verification`).set(auth(admin)).send({ status: 'REJECTED', note: 'Not a co-op program.' });
    const opportunity = await prisma.opportunity.create({ data: { companyId: company.id, title: 'Trainee', description: 'A real co-op opportunity.', major: 'CS', city: 'Riyadh', seats: 1, durationWeeks: 12, deadline: new Date(Date.now() + 30 * DAY) } });
    expect((await api().post('/api/applications').set(auth(s)).send({ opportunityId: opportunity.id })).status).toBe(201);
    expect((await api().post('/api/placements/claim').set(auth(s)).send(claim(company.id))).status).toBe(201);
    // ...but the old one cannot come back alongside it.
    expect((await api().put(`/api/placements/${id}/claim`).set(auth(s)).send(claim(company.id, { letter: undefined }))).status).toBe(409);
  });

  test('the letter is private and served safely', async () => {
    const admin = await createStaff('ADMIN', 'admin@example.com');
    const { company, session: companySession } = await companyWithAccount();
    const s = await register();
    const other = await register({ email: 'other@example.com', universityId: '441000999' });
    const id = (await api().post('/api/placements/claim').set(auth(s)).send(claim(company.id))).body.id;
    await api().patch(`/api/admin/placements/${id}/verification`).set(auth(admin)).send({ status: 'VERIFIED' });

    for (const session of [s, admin]) {
      const res = await api().get(`/api/placements/${id}/letter`).set(auth(session));
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toBe('application/pdf');
      expect(res.headers['content-disposition']).toMatch(/^attachment;/);
      expect(res.headers['content-security-policy']).toContain('sandbox');
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['cache-control']).toContain('no-store');
    }
    expect((await api().get(`/api/placements/${id}/letter`).set(auth(other))).status).toBe(404);
    // Even the verified company cannot download the student's letter.
    expect((await api().get(`/api/placements/${id}/letter`).set(auth(companySession))).status).toBe(403);
    expect((await api().get(`/api/placements/${id}/letter`)).status).toBe(401);
  });

  test('input, ownership and roles are enforced', async () => {
    const admin = await createStaff('ADMIN', 'admin@example.com');
    const { company, session: companySession } = await companyWithAccount();
    const hidden = await prisma.company.create({ data: { name: 'Hidden', city: 'Riyadh', sector: 'IT', verified: true, coopOpen: false } });
    const s = await register();
    const other = await register({ email: 'other@example.com', universityId: '441000999' });
    const post = (body, session = s) => api().post('/api/placements/claim').set(auth(session)).send(body);

    // Server-owned fields and mixed company inputs are refused.
    for (const extra of [{ verification: 'VERIFIED' }, { source: 'PLATFORM' }, { studentId: 99 }, { companyName: 'Acme', companyCity: 'Riyadh' }, { companyId: undefined }]) {
      expect((await post(claim(company.id, extra))).status).toBe(400);
    }
    // Only listed companies can be picked by id.
    expect((await post(claim(hidden.id))).status).toBe(404);
    expect((await post(claim(999999))).status).toBe(404);
    // Dates must make sense.
    expect((await post(claim(company.id, { startDate: iso(10), endDate: iso(5) }))).status).toBe(400);
    expect((await post(claim(company.id, { startDate: iso(0), endDate: iso(400) }))).status).toBe(400);
    expect((await post(claim(company.id, { startDate: iso(-500), endDate: iso(-400) }))).status).toBe(400);
    // Only PDFs and images, detected from the bytes; no scriptable formats.
    for (const letter of [
      Buffer.from('<html><script>alert(1)</script></html>').toString('base64'),
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>').toString('base64'),
      `data:application/pdf;base64,${Buffer.from('<script>alert(1)</script>').toString('base64')}`,
      'not base64!!',
    ]) {
      expect((await post(claim(company.id, { letter }))).status).toBe(400);
    }
    const tooBig = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(2 * 1024 * 1024)]).toString('base64');
    expect((await post(claim(company.id, { letter: tooBig }))).status).toBe(413);
    expect(await prisma.placement.count()).toBe(0);

    // The larger body limit applies to this route only.
    expect((await api().post('/api/tickets').set(auth(s)).send({ subject: 'Big', category: 'OTHER', body: 'x'.repeat(1.5 * 1024 * 1024) })).status).toBe(413);

    // Only students report placements, only for themselves; only admins verify.
    expect((await post(claim(company.id), companySession)).status).toBe(403);
    expect((await post(claim(company.id), admin)).status).toBe(403);
    const id = (await post(claim(company.id))).body.id;
    expect((await api().put(`/api/placements/${id}/claim`).set(auth(other)).send(claim(company.id))).status).toBe(404);
    expect((await api().patch(`/api/admin/placements/${id}/verification`).set(auth(s)).send({ status: 'VERIFIED' })).status).toBe(403);
    expect((await rawApi().post('/api/placements/claim').set(auth(other)).set('Origin', 'https://evil.example').send(claim(company.id))).status).toBe(403);
    expect((await rawApi().post('/api/placements/claim').send(claim(company.id))).status).toBe(403);
    expect((await prisma.placement.findUnique({ where: { id } })).verification).toBe('PENDING');
  });
});
