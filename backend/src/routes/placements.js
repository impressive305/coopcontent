import express, { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { HttpError, notFound, forbidden } from '../lib/errors.js';
import { currentStudent } from '../lib/actors.js';
import { MAX_LETTER_BASE64, parseLetter } from '../lib/letters.js';
import { authenticate, hasPermission, requireRole, requirePermission } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { assertSupervisorRoleEnabled } from '../lib/features.js';

const router = Router();
router.use(authenticate);

// A placement that counts: running, and not turned down by the training unit.
export const LIVE_PLACEMENT = { status: 'ACTIVE', verification: { not: 'REJECTED' } };
// Routes that take an acceptance letter; app.js leaves their body to the route's own parser.
export const LETTER_UPLOAD_PATH = /^\/api\/placements\/(?:\d+\/)?claim$/;

const placementInclude = {
  student: { include: { user: { select: { name: true, email: true } } } },
  company: { select: { id: true, name: true, city: true, verified: true } },
  supervisor: { select: { id: true, name: true, email: true } },
  application: { select: { opportunity: { select: { id: true, title: true } } } },
  letter: { select: { mimeType: true, size: true, uploadedAt: true } },
  _count: { select: { reports: true } },
};

// Which placements each role may see. A company sees a student's own report only
// once the training unit has verified it, so nobody can attach themselves to a company.
// Among staff, only system administrators reach placements (support and company
// reviewers do not: placements hold students' letters and reports).
const scopeFor = async (user) => {
  const { id, role } = user;
  switch (role) {
    case 'ADMIN':
      if (!hasPermission(user, 'SYSTEM')) throw forbidden();
      return {};
    case 'SUPERVISOR':
      return { supervisorId: id };
    case 'STUDENT':
      return { student: { userId: id } };
    case 'COMPANY':
      return { company: { userId: id }, verification: 'VERIFIED' };
    default:
      throw forbidden();
  }
};

// Loads a placement only if the user is a participant (or admin).
export const loadPlacementFor = async (user, placementId) => {
  const placement = await prisma.placement.findFirst({
    where: { id: placementId, ...(await scopeFor(user)) },
    include: placementInclude,
  });
  if (!placement) throw notFound('Placement');
  return placement;
};

const placementId = (req) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) throw notFound('Placement');
  return id;
};

router.get('/', async (req, res) => {
  const placements = await prisma.placement.findMany({
    where: await scopeFor(req.user),
    include: placementInclude,
    orderBy: { startDate: 'desc' },
  });
  res.json(placements);
});

// ---------- A student reports their own acceptance ----------

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_DAYS = 366;

const claimFields = {
  // A company from the directory, or the name and city of one that is not listed.
  companyId: z.int().positive().optional(),
  companyName: z.string().trim().min(2).max(200).optional(),
  companyCity: z.string().trim().min(2).max(100).optional(),
  title: z.string().trim().min(2).max(200),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
};
const oneCompany = (v) =>
  v.companyId !== undefined ? v.companyName === undefined && v.companyCity === undefined : v.companyName !== undefined && v.companyCity !== undefined;
const companyMessage = 'Choose a listed company, or enter the name and city of one that is not listed';
const letterField = z.string().max(MAX_LETTER_BASE64);
const claimSchema = z.strictObject({ ...claimFields, letter: letterField }).refine(oneCompany, companyMessage);
// A correction after a rejection: the letter already on file can stay.
const resubmitSchema = z.strictObject({ ...claimFields, letter: letterField.optional() }).refine(oneCompany, companyMessage);

const checkClaimDates = ({ startDate, endDate }) => {
  if (endDate <= startDate) throw new HttpError(400, 'End date must be after the start date');
  if (endDate - startDate > MAX_DAYS * DAY_MS) throw new HttpError(400, 'Training cannot be longer than a year');
  if (Math.abs(startDate - Date.now()) > MAX_DAYS * DAY_MS) throw new HttpError(400, 'Start date must be within a year of today');
};

// A listed company, an existing one with the same name, or a new entry for the
// training unit to review (it stays out of the student directory until approved).
const resolveCompany = async (tx, { companyId, companyName, companyCity }, userId) => {
  if (companyId !== undefined) {
    const listed = await tx.company.findFirst({ where: { id: companyId, verified: true, coopOpen: true }, select: { id: true } });
    if (!listed) throw notFound('Company');
    return listed.id;
  }
  const existing = await tx.company.findFirst({ where: { name: { equals: companyName, mode: 'insensitive' } }, select: { id: true } });
  if (existing) return existing.id;
  const user = await tx.user.findUnique({ where: { id: userId }, select: { name: true } });
  const created = await tx.company.create({
    data: {
      name: companyName,
      city: companyCity,
      sector: 'غير محدد',
      notes: { create: { authorId: userId, body: `أضافها الطالب ${user.name} عند تسجيل قبوله في التدريب. راجع بياناتها قبل إظهارها في دليل الطلاب.` } },
    },
    select: { id: true },
  });
  return created.id;
};

// Uploads are throttled per account, after authentication.
const claimLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `user:${req.user.id}`,
  message: { error: 'Too many requests' },
  skip: () => process.env.NODE_ENV === 'test',
});
// Parsed only here, for signed-in students: the letter makes the body larger than elsewhere.
const letterBody = express.json({ limit: '3mb' });

// The training starts right away; the training unit verifies the letter afterwards.
router.post('/claim', requireRole('STUDENT'), claimLimiter, letterBody, validate(claimSchema), async (req, res) => {
  const student = await currentStudent(req.user.id);
  checkClaimDates(req.body);
  const letter = parseLetter(req.body.letter);
  const placement = await prisma.$transaction(async (tx) => {
    if (await tx.placement.findFirst({ where: { studentId: student.id, ...LIVE_PLACEMENT } })) {
      throw new HttpError(409, 'Student already has an active placement');
    }
    const companyId = await resolveCompany(tx, req.body, req.user.id);
    const { title, startDate, endDate } = req.body;
    return tx.placement.create({
      data: { studentId: student.id, companyId, title, startDate, endDate, source: 'STUDENT', verification: 'PENDING', letter: { create: letter } },
      include: placementInclude,
    });
  });
  res.status(201).json(placement);
});

// Fixing a report the training unit sent back (or one still waiting): it goes back to the queue.
router.put('/:id/claim', requireRole('STUDENT'), claimLimiter, letterBody, validate(resubmitSchema), async (req, res) => {
  const student = await currentStudent(req.user.id);
  const id = placementId(req);
  checkClaimDates(req.body);
  const letter = req.body.letter === undefined ? null : parseLetter(req.body.letter);
  const placement = await prisma.$transaction(async (tx) => {
    const own = await tx.placement.findFirst({ where: { id, studentId: student.id, source: 'STUDENT' } });
    if (!own) throw notFound('Placement');
    if (own.verification === 'VERIFIED') throw new HttpError(409, 'Placement is already verified');
    if (own.status !== 'ACTIVE') throw new HttpError(409, 'Placement is not active');
    // Coming back from a rejection must not create a second live placement.
    if (await tx.placement.findFirst({ where: { studentId: student.id, id: { not: id }, ...LIVE_PLACEMENT } })) {
      throw new HttpError(409, 'Student already has an active placement');
    }
    const companyId = await resolveCompany(tx, req.body, req.user.id);
    const { title, startDate, endDate } = req.body;
    return tx.placement.update({
      where: { id },
      data: {
        companyId, title, startDate, endDate, verification: 'PENDING', reviewNote: null, verifiedAt: null,
        ...(letter && { letter: { upsert: { create: letter, update: { ...letter, uploadedAt: new Date() } } } }),
      },
      include: placementInclude,
    });
  });
  res.json(placement);
});

// The letter itself: only for the student who uploaded it and the admins.
router.get('/:id/letter', requireRole('STUDENT', 'ADMIN'), async (req, res) => {
  const placement = await loadPlacementFor(req.user, placementId(req));
  const letter = await prisma.placementLetter.findUnique({ where: { placementId: placement.id } });
  if (!letter) throw notFound('Letter');
  const pdf = letter.mimeType === 'application/pdf';
  res.set({
    'Content-Type': letter.mimeType,
    'Content-Length': String(letter.size),
    // PDFs are downloaded rather than rendered by the browser; images show inline.
    'Content-Disposition': `${pdf ? 'attachment' : 'inline'}; filename="acceptance-letter-${placement.id}.${pdf ? 'pdf' : letter.mimeType.split('/')[1]}"`,
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, no-store',
  });
  res.send(letter.data);
});

router.get('/:id', async (req, res) => {
  res.json(await loadPlacementFor(req.user, placementId(req)));
});

router.patch(
  '/:id/supervisor',
  requirePermission('SYSTEM'),
  validate(z.object({ supervisorId: z.int().positive() })),
  async (req, res) => {
    assertSupervisorRoleEnabled();
    const supervisor = await prisma.user.findUnique({ where: { id: req.body.supervisorId } });
    if (!supervisor || supervisor.role !== 'SUPERVISOR') throw new HttpError(400, 'User is not a supervisor');
    const placement = await prisma.placement.update({
      where: { id: placementId(req) },
      data: { supervisorId: supervisor.id },
      include: placementInclude,
    });
    res.json(placement);
  },
);

router.patch('/:id/complete', requireRole('SUPERVISOR', 'ADMIN'), async (req, res) => {
  const placement = await loadPlacementFor(req.user, placementId(req));
  if (placement.status === 'COMPLETED') throw new HttpError(409, 'Placement already completed');
  const finalApproved = await prisma.report.count({
    where: { placementId: placement.id, type: 'FINAL', status: 'APPROVED' },
  });
  if (!finalApproved) throw new HttpError(409, 'An approved final report is required');
  const updated = await prisma.placement.update({
    where: { id: placement.id },
    data: { status: 'COMPLETED' },
    include: placementInclude,
  });
  res.json(updated);
});

export default router;
