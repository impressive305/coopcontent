import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { HttpError, notFound } from '../lib/errors.js';
import { currentCompany } from '../lib/actors.js';
import { authenticate, requireRole, hasPermission } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(authenticate);

export const WORK_MODES = ['ONSITE', 'REMOTE', 'HYBRID'];

// Strict and bounded: the company and the admin edit these fields only.
const opportunityFields = {
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(5000),
  requirements: z.string().trim().max(3000).nullable().optional(),
  major: z.string().trim().min(2).max(200),
  city: z.string().trim().min(2).max(100),
  workMode: z.enum(WORK_MODES),
  paid: z.boolean(),
  seats: z.int().min(1).max(500),
  durationWeeks: z.int().min(4).max(52),
  deadline: z.coerce.date(),
};
export const opportunitySchema = z.strictObject({
  ...opportunityFields,
  workMode: opportunityFields.workMode.default('ONSITE'),
  paid: opportunityFields.paid.default(false),
});
// Edits change only what is sent.
export const opportunityUpdateSchema = z.strictObject(opportunityFields).partial().extend({ isOpen: z.boolean().optional() });

// The fields of a student a company sees when they apply to it: enough to decide,
// nothing more (no university ID, no account details).
export const applicantSelect = {
  id: true,
  major: true,
  university: true,
  degree: true,
  gpa: true,
  gpaScale: true,
  skills: true,
  user: { select: { name: true, email: true } },
};

const opportunityId = (req) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw notFound('Opportunity');
  return id;
};

// One of the signed-in company's own opportunities; anyone else's looks missing.
const ownOpportunity = async (req) => {
  const company = await currentCompany(req.user.id);
  const opportunity = await prisma.opportunity.findFirst({ where: { id: opportunityId(req), companyId: company.id } });
  if (!opportunity) throw notFound('Opportunity');
  return opportunity;
};

const listQuery = z.object({
  q: z.string().trim().optional(),
  major: z.string().trim().optional(),
  city: z.string().trim().optional(),
});

const companySummary = { select: { id: true, name: true, city: true, sector: true } };

router.get('/', validate(listQuery, 'query'), async (req, res) => {
  const { q, major, city } = req.validQuery;
  const opportunities = await prisma.opportunity.findMany({
    where: {
      isOpen: true,
      deadline: { gte: new Date() },
      company: { verified: true },
      major: major ? { equals: major, mode: 'insensitive' } : undefined,
      city: city ? { equals: city, mode: 'insensitive' } : undefined,
      OR: q
        ? [
            { title: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
          ]
        : undefined,
    },
    include: { company: companySummary },
    orderBy: { deadline: 'asc' },
  });
  res.json(opportunities);
});

router.get('/mine', requireRole('COMPANY'), async (req, res) => {
  const company = await currentCompany(req.user.id);
  const opportunities = await prisma.opportunity.findMany({
    where: { companyId: company.id },
    include: { _count: { select: { applications: true } } },
    orderBy: { createdAt: 'desc' },
  });
  // Applicants per status, so each opportunity shows what is waiting and how many seats are filled.
  const counts = await prisma.application.groupBy({
    by: ['opportunityId', 'status'],
    where: { opportunity: { companyId: company.id } },
    _count: true,
  });
  res.json(opportunities.map((o) => ({
    ...o,
    applicants: Object.fromEntries(counts.filter((c) => c.opportunityId === o.id).map((c) => [c.status, c._count])),
  })));
});

router.get('/:id', async (req, res) => {
  const opportunity = await prisma.opportunity.findUnique({
    where: { id: opportunityId(req) },
    include: { company: { select: { ...companySummary.select, verified: true, userId: true } } },
  });
  // Until an admin accepts the company, its opportunities look missing to everyone
  // except the company itself and admins, the same as the list and the directory.
  const visible = opportunity
    && (opportunity.company.verified || hasPermission(req.user, 'COMPANIES') || opportunity.company.userId === req.user.id);
  if (!visible) throw notFound('Opportunity');
  const { verified: _verified, userId: _userId, ...company } = opportunity.company;
  res.json({ ...opportunity, company });
});

router.post('/', requireRole('COMPANY'), validate(opportunitySchema), async (req, res) => {
  const company = await currentCompany(req.user.id);
  if (!company.verified) throw new HttpError(403, 'Company must be verified by an admin first');
  const opportunity = await prisma.opportunity.create({ data: { ...req.body, companyId: company.id } });
  res.status(201).json(opportunity);
});

router.patch('/:id', requireRole('COMPANY'), validate(opportunityUpdateSchema), async (req, res) => {
  const existing = await ownOpportunity(req);
  const opportunity = await prisma.opportunity.update({ where: { id: existing.id }, data: req.body });
  res.json(opportunity);
});

// An opportunity nobody applied to can be removed; otherwise it is closed instead,
// so students keep their application history.
router.delete('/:id', requireRole('COMPANY'), async (req, res) => {
  const existing = await ownOpportunity(req);
  if (await prisma.application.count({ where: { opportunityId: existing.id } })) {
    throw new HttpError(409, 'Opportunity has applications; close it instead');
  }
  await prisma.opportunity.delete({ where: { id: existing.id } });
  res.status(204).end();
});

router.get('/:id/applications', requireRole('COMPANY'), async (req, res) => {
  const opportunity = await ownOpportunity(req);
  const applications = await prisma.application.findMany({
    where: { opportunityId: opportunity.id },
    include: { student: { select: applicantSelect } },
    orderBy: { createdAt: 'asc' },
  });
  res.json(applications);
});

export default router;
