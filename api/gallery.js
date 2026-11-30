import { json, readCatalog } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed' });
  try { return json(res, 200, await readCatalog()); }
  catch (error) { console.error(error); return json(res, 500, { error: 'Could not load the gallery.' }); }
}
