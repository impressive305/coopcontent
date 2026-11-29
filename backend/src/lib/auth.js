import jwt from 'jsonwebtoken';

const secret = () => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set');
  return process.env.JWT_SECRET;
};

// `at` is the issue time in milliseconds (`iat` has only seconds), so a password
// change ends even the sessions opened earlier in the same second.
export const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role, at: Date.now() }, secret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });

export const verifyToken = (token) => jwt.verify(token, secret());

// bcrypt work factor for password hashes (2^12 rounds).
export const BCRYPT_ROUNDS = 12;
