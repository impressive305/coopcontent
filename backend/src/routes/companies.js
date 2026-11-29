import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { notFound } from '../lib/errors.js';
import { currentCompany } from '../lib/actors.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { deleteLogo, logoUploadSchema, logoVersion, logoVersionSelect, saveLogo } from '../lib/logos.js';
import { applicantSelect } from './opportunities.js';

const router = Router();
router.use(authenticate);

const optional = (schema) => schema.nullable().optional();

// The directory profile students see; edited by the company or the admin.
// Strict: review status, `verified` and the `accredited` badge are never set through it.
export const companyProfileSchema = z.strictObject({
  name: z.string().trim().min(2).max(200),
  city: z.string().trim().min(2).max(100),
  sector: z.string().trim().min(2).max(100),
  description: optional(z.string().trim().max(3000)),
  website: optional(z.url({ protocol: /^https?$/ })),
  contactEmail: optional(z.string().trim().toLowerCase().pipe(z.email())),
  phone: optional(z.string().trim().max(30)),
  address: optional(z.string().trim().max(300)),
  majors: z.array(z.string().trim().min(1).max(100)).max(30).default([]),
  coopOpen: z.boolean().default(true),
});

const openOpportunity = () => ({ isOpen: true, deadline: { gte: new Date() } });

// Students apply to the contact email, falling back to the company account's email.
const forDirectory = ({ user, crNumber, userId, logo, reviewStatus, reviewedAt, ...company }) => ({
  ...company,
  email: company.contactEmail ?? user?.email ?? null,
  logoVersion: logoVersion(logo),
});

const directoryInclude = { user: { select: { email: true } }, ...logoVersionSelect };

router.get('/', async (_req, res) => {
  const companies = await prisma.company.findMany({
    where: { verified: true, coopOpen: true },
    include: { ...directoryInclude, _count: { select: { opportunities: { where: openOpportunity() } } } },
    orderBy: { name: 'asc' },
  });
  res.json(companies.map(forDirectory));
});

router.get('/me', requireRole('COMPANY'), async (req, res) => {
  const company = await currentCompany(req.user.id);
  const logo = await prisma.companyLogo.findUnique({ where: { companyId: company.id }, select: { updatedAt: true } });
  res.json({ ...company, logoVersion: logoVersion(logo) });
});

router.put('/me/logo', requireRole('COMPANY'), validate(logoUploadSchema), async (req, res) => {
  const company = await currentCompany(req.user.id);
  const logo = await saveLogo(company.id, req.body.image);
  res.json({ logoVersion: logoVersion(logo) });
});

router.delete('/me/logo', requireRole('COMPANY'), async (req, res) => {
  const company = await currentCompany(req.user.id);
  await deleteLogo(company.id);
  res.status(204).end();
});

router.patch('/me', requireRole('COMPANY'), validate(companyProfileSchema.partial()), async (req, res) => {
  const company = await currentCompany(req.user.id);
  res.json(await prisma.company.update({ where: { id: company.id }, data: req.body }));
});

// Everyone who applied to the company's opportunities, newest first, optionally narrowed.
const applicationsQuery = z.object({
  status: z.enum(['PENDING', 'ACCEPTED', 'REJECTED', 'WITHDRAWN']).optional(),
  opportunityId: z.coerce.number().int().positive().optional(),
});

router.get('/me/applications', requireRole('COMPANY'), validate(applicationsQuery, 'query'), async (req, res) => {
  const company = await currentCompany(req.user.id);
  const { status, opportunityId } = req.validQuery;
  const applications = await prisma.application.findMany({
    // Scoped to this company's opportunities, whatever opportunityId is asked for.
    where: { status, opportunityId, opportunity: { companyId: company.id } },
    include: {
      student: { select: applicantSelect },
      opportunity: { select: { id: true, title: true, seats: true, isOpen: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 1000,
  });
  res.json(applications);
});

// The company's overview numbers.
router.get('/me/stats', requireRole('COMPANY'), async (req, res) => {
  const company = await currentCompany(req.user.id);
  const mine = { companyId: company.id };
  const [opportunities, openOpportunities, applications, trainees, completed] = await Promise.all([
    prisma.opportunity.count({ where: mine }),
    prisma.opportunity.count({ where: { ...mine, ...openOpportunity() } }),
    prisma.application.groupBy({ by: ['status'], where: { opportunity: mine }, _count: true }),
    // The company only counts trainees the training unit has verified.
    prisma.placement.count({ where: { ...mine, status: 'ACTIVE', verification: 'VERIFIED' } }),
    prisma.placement.count({ where: { ...mine, status: 'COMPLETED', verification: 'VERIFIED' } }),
  ]);
  res.json({
    opportunities,
    openOpportunities,
    applications: Object.fromEntries(applications.map((a) => [a.status, a._count])),
    trainees,
    completed,
  });
});

router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw notFound('Company');
  const company = await prisma.company.findFirst({
    where: { id, verified: true },
    include: { ...directoryInclude, opportunities: { where: openOpportunity(), orderBy: { deadline: 'asc' } } },
  });
  if (!company) throw notFound('Company');
  res.json(forDirectory(company));
});

export default router;
