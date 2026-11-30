import { createSession, isConfigured, json, sameOrigin, setSessionCookie } from '../_lib.js';
import { timingSafeEqual } from 'node:crypto';

export default function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
  if (!sameOrigin(req)) return json(res, 403, { error: 'Request origin could not be verified.' });
  if (!isConfigured()) return json(res, 503, { error: 'Admin setup is incomplete. Add ADMIN_PASSWORD, ADMIN_SESSION_SECRET, and BLOB_READ_WRITE_TOKEN in Vercel.' });
  const supplied = Buffer.from(String(req.body?.password || ''));
  const expected = Buffer.from(process.env.ADMIN_PASSWORD);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return json(res, 401, { error: 'That password did not match.' });
  setSessionCookie(res, createSession());
  return json(res, 200, { authenticated: true });
}
