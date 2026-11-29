import { HttpError } from '../lib/errors.js';

export const errorHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }
  // Body parser failures are the client's: an oversized or malformed body.
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large' });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed request body' });
  if (err?.code === 'P2002') {
    return res.status(409).json({ error: 'Duplicate value', details: err.meta?.target });
  }
  if (err?.code === 'P2025') {
    return res.status(404).json({ error: 'Resource not found' });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
};
