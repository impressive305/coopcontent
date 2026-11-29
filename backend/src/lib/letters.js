import { HttpError } from './errors.js';

// Acceptance letters students upload when they report a placement.
export const MAX_LETTER_BYTES = 2 * 1024 * 1024;
// Base64 is 4/3 of the bytes, plus room for a data URL prefix.
export const MAX_LETTER_BASE64 = Math.ceil((MAX_LETTER_BYTES * 4) / 3) + 200;

// The type comes from the file's own bytes, never from the client or the file name.
// PDF and raster images only: no SVG, HTML or Office files, which can carry scripts.
const detectType = (buf) => {
  if (buf.length > 5 && buf.toString('ascii', 0, 5) === '%PDF-') return 'application/pdf';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
};

export const parseLetter = (file) => {
  const base64 = file.replace(/^data:[a-z]+\/[a-z0-9+.-]+;base64,/i, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) throw new HttpError(400, 'Letter must be base64 encoded');
  const data = Buffer.from(base64, 'base64');
  if (data.length > MAX_LETTER_BYTES) throw new HttpError(413, 'Letter must be 2 MB or smaller');
  const mimeType = detectType(data);
  if (!mimeType) throw new HttpError(400, 'Letter must be a PDF or an image');
  return { data, mimeType, size: data.length };
};
