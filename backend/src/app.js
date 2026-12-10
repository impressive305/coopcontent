import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import opportunityRoutes from './routes/opportunities.js';
import applicationRoutes from './routes/applications.js';
import placementRoutes, { LETTER_UPLOAD_PATH } from './routes/placements.js';
import reportRoutes from './routes/reports.js';
import planRoutes from './routes/plans.js';
import studentRoutes from './routes/students.js';
import companyRoutes from './routes/companies.js';
import logoRoutes from './routes/logos.js';
import { adminTicketRoutes, ticketRoutes } from './routes/tickets.js';
import { errorHandler } from './middleware/error.js';
import { allowedOrigins, requireTrustedOrigin } from './middleware/origin.js';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

// Same JSON shape as every other API error, so the frontend can translate it; retryAfter
// (seconds) lets it tell the user how long to wait.
const limiter = (options) =>
  rateLimit({
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      const retryAfter = Math.max(1, Math.ceil((req.rateLimit.resetTime - Date.now()) / 1000));
      res.status(429).json({ error: 'Too many requests', retryAfter });
    },
    ...options,
  });

// The key is the address being guessed, so spreading attempts over many IPs does not help.
// Read before validation, so it is normalised the way the login schema does and bounded.
const loginEmailKey = (req) => {
  const email = req.body?.email;
  return typeof email === 'string' ? `login:${email.trim().toLowerCase().slice(0, 254)}` : `login-ip:${ipKeyGenerator(req.ip)}`;
};

// Successful logins are not counted, so a user who signs in and out often is never blocked.
const loginLimiters = () => [
  // One IP trying many accounts.
  limiter({ windowMs: 15 * MINUTE, limit: 100, skipSuccessfulRequests: true }),
  // Many guesses at one account.
  limiter({ windowMs: 15 * MINUTE, limit: 10, skipSuccessfulRequests: true, keyGenerator: loginEmailKey }),
];

// throttleAuth is off in tests so suites can log in freely; a test turns it on to check the limiter.
export const createApp = ({ throttleAuth = process.env.NODE_ENV !== 'test' } = {}) => {
  const app = express();
  app.use(helmet());
  // credentials: the session cookie travels with requests from the frontend.
  app.use(cors({ origin: allowedOrigins(), credentials: true }));
  app.use(requireTrustedOrigin);
  // Acceptance letters are larger than other bodies: their routes parse the body
  // themselves, after checking the session, so anonymous requests never get the bigger limit.
  const json = express.json({ limit: '1mb' });
  app.use((req, res, next) => (LETTER_UPLOAD_PATH.test(req.path) ? next() : json(req, res, next)));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

  // Only the routes that check a password or create an account are limited. Reading the
  // session (/auth/me) happens on every page, so limiting it locked users out of the app.
  if (throttleAuth) {
    app.post('/api/auth/login', ...loginLimiters());
    app.post('/api/auth/register/*path', limiter({ windowMs: HOUR, limit: 20 }));
    app.post('/api/auth/password', limiter({ windowMs: 15 * MINUTE, limit: 10, skipSuccessfulRequests: true }));
  }
  app.use('/api/auth', authRoutes);
  // Before /api/admin: it has its own admin-only guard.
  app.use('/api/admin/tickets', adminTicketRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/tickets', ticketRoutes);
  app.use('/api/opportunities', opportunityRoutes);
  app.use('/api/applications', applicationRoutes);
  app.use('/api/placements', placementRoutes);
  app.use('/api/plans', planRoutes);
  app.use('/api/students', studentRoutes);
  app.use('/api/companies', companyRoutes);
  app.use('/api/logos', logoRoutes);
  app.use('/api', reportRoutes);

  app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
  app.use(errorHandler);
  return app;
};
