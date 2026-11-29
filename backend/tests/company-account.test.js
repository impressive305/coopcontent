import bcrypt from 'bcryptjs';
import { api, auth, createStaff, prisma, resetDb, sessionOf } from './setup.js';

const student = {
  name: 'Noura',
  email: 'noura@example.com',
  password: 'Coop-Train-2026',
  universityId: '441000123',
  university: 'KSU',
  major: 'Computer Science',
  degree: 'BACHELOR',
  gpa: 4.5,
  gpaScale: 5,
  skills: ['SQL', 'Python'],
};

const DAY = 24 * 60 * 60 * 1000;
const opportunity = {
  title: 'Data analyst trainee',
  description: 'Build dashboards and reports with the analytics team.',
  requirements: 'SQL basics, GPA 3.5 of 5 or above',
  major: 'Computer Science',
  city: 'Riyadh',
  workMode: 'HYBRID',
  paid: true,
  seats: 2,
  durationWeeks: 16,
  deadline: new Date(Date.now() + 30 * DAY).toISOString(),
};

const companyAccount = async (email, name, verified = true) => {
  await prisma.user.create({
    data: { name: `${name} HR`, email, role: 'COMPANY', passwordHash: await bcrypt.hash('Password123', 4), company: { create: { name, city: 'Riyadh', sector: 'IT', verified, reviewStatus: verified ? 'APPROVED' : 'PENDING' } } },
  });
  return sessionOf(await api().post('/api/auth/login').send({ email, password: 'Password123' }));
};
const register = async (overrides = {}) => sessionOf(await api().post('/api/auth/register/student').send({ ...student, ...overrides }));

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe('company account', () => {
  test('a company posts, edits and manages its opportunities and sees who applied', async () => {
    const acme = await companyAccount('hr@acme.example', 'Acme');
    const s = await register();

    const created = await api().post('/api/opportunities').set(auth(acme)).send(opportunity);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ workMode: 'HYBRID', paid: true, requirements: opportunity.requirements });
    const id = created.body.id;

    // Defaults apply on create only; an edit changes just what is sent.
    const minimal = await api().post('/api/opportunities').set(auth(acme)).send({ ...opportunity, title: 'Second', workMode: undefined, paid: undefined, requirements: undefined });
    expect(minimal.body).toMatchObject({ workMode: 'ONSITE', paid: false, requirements: null });
    const edited = await api().patch(`/api/opportunities/${id}`).set(auth(acme)).send({ seats: 3 });
    expect(edited.body).toMatchObject({ seats: 3, workMode: 'HYBRID', paid: true });

    // Students see the new details.
    const company = (await api().get('/api/companies').set(auth(s))).body.find((c) => c.name === 'Acme');
    const detail = await api().get(`/api/companies/${company.id}`).set(auth(s));
    expect(detail.body.opportunities.find((o) => o.id === id)).toMatchObject({ workMode: 'HYBRID', paid: true });

    expect((await api().post('/api/applications').set(auth(s)).send({ opportunityId: id, coverLetter: 'I love data.' })).status).toBe(201);

    // Counts per opportunity, the applicants list and the overview numbers.
    const mine = await api().get('/api/opportunities/mine').set(auth(acme));
    expect(mine.body.find((o) => o.id === id).applicants).toEqual({ PENDING: 1 });
    const applicants = await api().get('/api/companies/me/applications').set(auth(acme));
    expect(applicants.body).toHaveLength(1);
    expect(applicants.body[0]).toMatchObject({
      coverLetter: 'I love data.',
      opportunity: { id, title: opportunity.title },
      student: { university: 'KSU', major: 'Computer Science', degree: 'BACHELOR', gpaScale: 5, skills: ['SQL', 'Python'], user: { name: 'Noura', email: student.email } },
    });
    // Only what the decision needs: no university ID or account details.
    expect(applicants.body[0].student.universityId).toBeUndefined();
    expect(applicants.body[0].student.userId).toBeUndefined();
    expect((await api().get(`/api/opportunities/${id}/applications`).set(auth(acme))).body[0].student.universityId).toBeUndefined();
    expect((await api().get('/api/companies/me/applications?status=ACCEPTED').set(auth(acme))).body).toEqual([]);
    expect((await api().get(`/api/companies/me/applications?opportunityId=${minimal.body.id}`).set(auth(acme))).body).toEqual([]);
    expect((await api().get('/api/companies/me/stats').set(auth(acme))).body).toEqual({ opportunities: 2, openOpportunities: 2, applications: { PENDING: 1 }, trainees: 0, completed: 0 });

    // An opportunity with applicants is closed, not deleted; an empty one can be deleted.
    expect((await api().delete(`/api/opportunities/${id}`).set(auth(acme))).status).toBe(409);
    expect((await api().delete(`/api/opportunities/${minimal.body.id}`).set(auth(acme))).status).toBe(204);
    expect((await api().patch(`/api/opportunities/${id}`).set(auth(acme)).send({ isOpen: false })).body.isOpen).toBe(false);
  });

  test("a company cannot see or touch another company's opportunities or applicants", async () => {
    const acme = await companyAccount('hr@acme.example', 'Acme');
    const rival = await companyAccount('hr@rival.example', 'Rival');
    const s = await register();
    const id = (await api().post('/api/opportunities').set(auth(acme)).send(opportunity)).body.id;
    await api().post('/api/applications').set(auth(s)).send({ opportunityId: id });

    expect((await api().patch(`/api/opportunities/${id}`).set(auth(rival)).send({ seats: 99 })).status).toBe(404);
    expect((await api().delete(`/api/opportunities/${id}`).set(auth(rival))).status).toBe(404);
    expect((await api().get(`/api/opportunities/${id}/applications`).set(auth(rival))).status).toBe(404);
    // Asking for another company's opportunity id returns nothing, not its applicants.
    expect((await api().get(`/api/companies/me/applications?opportunityId=${id}`).set(auth(rival))).body).toEqual([]);
    expect((await api().get('/api/companies/me/stats').set(auth(rival))).body.applications).toEqual({});
    // Students and admins have no company endpoints.
    expect((await api().get('/api/companies/me/applications').set(auth(s))).status).toBe(403);
    const admin = await createStaff('ADMIN', 'admin@example.com');
    expect((await api().get('/api/companies/me/stats').set(auth(admin))).status).toBe(403);
    expect((await prisma.opportunity.findUnique({ where: { id } })).seats).toBe(2);
  });

  test('opportunity input is strict and bounded', async () => {
    const acme = await companyAccount('hr@acme.example', 'Acme');
    const pending = await companyAccount('hr@new.example', 'New Co', false);
    const post = (body, session = acme) => api().post('/api/opportunities').set(auth(session)).send(body);
    for (const extra of [{ companyId: 99 }, { isOpen: false, extra: 1 }, { workMode: 'MARS' }, { paid: 'yes' }, { title: 'x'.repeat(201) }, { description: 'x'.repeat(5001) }, { requirements: 'x'.repeat(3001) }, { city: 'x'.repeat(101) }]) {
      expect((await post({ ...opportunity, ...extra })).status).toBe(400);
    }
    expect((await post(opportunity, pending)).status).toBe(403);
    const id = (await post(opportunity)).body.id;
    expect((await api().patch(`/api/opportunities/${id}`).set(auth(acme)).send({ companyId: 2 })).status).toBe(400);
    expect((await api().patch('/api/opportunities/abc').set(auth(acme)).send({ seats: 1 })).status).toBe(404);
    expect((await api().get('/api/companies/abc')).status).toBe(401);
    expect((await api().get('/api/companies/me/applications?status=EVIL').set(auth(acme))).status).toBe(400);
  });
});
