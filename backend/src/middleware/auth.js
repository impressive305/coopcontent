import { verifyToken } from '../lib/auth.js';
import { HttpError } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import { supervisorRoleEnabled } from '../lib/features.js';
import { readSession } from '../lib/session.js';

// While a temporary password is in place, the account can only read itself and set a new one.
const ALLOWED_BEFORE_PASSWORD_CHANGE = new Set(['/api/auth/me', '/api/auth/password']);

// Checks the token, then the account itself, so suspensions, role and permission
// changes by the admin take effect immediately rather than when the token expires.
export const authenticate = async (req, _res, next) => {
  const token = readSession(req);
  if (!token) return next(new HttpError(401, 'Authentication required'));
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return next(new HttpError(401, 'Invalid or expired token'));
  }
  const user = await prisma.user.findUnique({
    where: { id: Number(payload.sub) },
    select: { id: true, role: true, isActive: true, adminPermissions: true, mustChangePassword: true, passwordChangedAt: true },
  });
  if (!user) return next(new HttpError(401, 'Account no longer exists'));
  if (!user.isActive) return next(new HttpError(403, 'This account is suspended'));
  if (user.role === 'SUPERVISOR' && !supervisorRoleEnabled()) return next(new HttpError(403, 'The supervisor role is currently disabled'));
  // A password change or reset ends every session issued before it.
  const issuedAt = payload.at ?? payload.iat * 1000;
  if (user.passwordChangedAt && issuedAt < user.passwordChangedAt.getTime()) {
    return next(new HttpError(401, 'Invalid or expired token'));
  }
  if (user.mustChangePassword && !ALLOWED_BEFORE_PASSWORD_CHANGE.has(req.baseUrl + req.path)) {
    return next(new HttpError(403, 'Password change required'));
  }
  req.user = { id: user.id, role: user.role, permissions: user.role === 'ADMIN' ? user.adminPermissions : [] };
  next();
};

// Staff access: SYSTEM may do everything; others only what one of `permissions` covers.
export const hasPermission = (user, ...permissions) =>
  user?.role === 'ADMIN' && (user.permissions.includes('SYSTEM') || permissions.some((p) => user.permissions.includes(p)));

export const requirePermission = (...permissions) => (req, _res, next) => {
  if (!hasPermission(req.user, ...permissions)) return next(new HttpError(403, 'Forbidden'));
  next();
};

// Role-based access control: allow only the listed roles.
export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) return next(new HttpError(403, 'Forbidden'));
  next();
};
