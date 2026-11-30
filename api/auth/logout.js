import { json, sameOrigin, setSessionCookie } from '../_lib.js';

export default function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
  if (!sameOrigin(req)) return json(res, 403, { error: 'Request origin could not be verified.' });
  setSessionCookie(res, '', 0);
  return json(res, 200, { authenticated: false });
}
