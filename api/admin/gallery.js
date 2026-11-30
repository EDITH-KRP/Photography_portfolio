import { hasSession, json, readCatalog, sameOrigin, saveCatalog, validCatalog } from '../_lib.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    if (!hasSession(req)) return json(res, 401, { error: 'Sign in to manage the gallery.' });
    try { return json(res, 200, await readCatalog()); }
    catch (error) { console.error(error); return json(res, 500, { error: 'Could not load the gallery.' }); }
  }
  if (req.method !== 'PUT') return json(res, 405, { error: 'Method not allowed' });
  if (!sameOrigin(req)) return json(res, 403, { error: 'Request origin could not be verified.' });
  if (!hasSession(req)) return json(res, 401, { error: 'Your session expired. Sign in again.' });
  if (!validCatalog(req.body)) return json(res, 400, { error: 'The gallery changes are not valid.' });
  try { await saveCatalog(req.body); return json(res, 200, { saved: true, count: req.body.items.length }); }
  catch (error) { console.error(error); return json(res, 500, { error: 'Could not save. Check the Vercel Blob store connection.' }); }
}
