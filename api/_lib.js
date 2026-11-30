import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { list, put } from '@vercel/blob';

const catalogPath = 'portfolio-gallery/catalog.json';
const cookieName = 'prajwal_admin';

export function json(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export function isConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_SESSION_SECRET && process.env.BLOB_READ_WRITE_TOKEN);
}

function signature(value) {
  return createHmac('sha256', process.env.ADMIN_SESSION_SECRET || 'unconfigured').update(value).digest('base64url');
}

export function createSession() {
  const payload = Buffer.from(JSON.stringify({ sub: 'admin', exp: Date.now() + 8 * 60 * 60 * 1000 })).toString('base64url');
  return `${payload}.${signature(payload)}`;
}

export function hasSession(req) {
  if (!process.env.ADMIN_SESSION_SECRET) return false;
  const cookie = (req.headers.cookie || '').split(';').map(part => part.trim()).find(part => part.startsWith(`${cookieName}=`));
  if (!cookie) return false;
  let token;
  try { token = decodeURIComponent(cookie.slice(cookieName.length + 1)); }
  catch { return false; }
  const [payload, supplied, extra] = token.split('.');
  if (!payload || !supplied || extra) return false;
  const expected = signature(payload);
  const a = Buffer.from(supplied), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.sub === 'admin' && data.exp > Date.now();
  } catch { return false; }
}

export function setSessionCookie(res, token, maxAge = 8 * 60 * 60) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${cookieName}=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`);
}

export function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return false;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const protocol = req.headers['x-forwarded-proto'] || 'https';
  return origin === `${protocol}://${host}` || (protocol !== 'https' && origin === `http://${host}`);
}

export async function baselineCatalog() {
  const raw = await readFile(new URL('../assets/gallery.json', import.meta.url), 'utf8');
  return JSON.parse(raw);
}

export async function readCatalog() {
  const fallback = await baselineCatalog();
  if (!process.env.BLOB_READ_WRITE_TOKEN) return fallback;
  try {
    const result = await list({ prefix: catalogPath, limit: 1 });
    const blob = result.blobs.find(item => item.pathname === catalogPath);
    if (!blob) return fallback;
    const response = await fetch(blob.url, { cache: 'no-store' });
    if (!response.ok) return fallback;
    const catalog = await response.json();
    return validCatalog(catalog) ? catalog : fallback;
  } catch (error) {
    console.error('Gallery catalog read failed:', error.message);
    return fallback;
  }
}

export function validCatalog(value) {
  if (!value || !Array.isArray(value.categories) || !Array.isArray(value.items) || value.items.length > 300 || value.categories.length > 30) return false;
  const ids = new Set();
  for (const category of value.categories) {
    if (!/^[a-z0-9-]{1,32}$/.test(category.id) || typeof category.label !== 'string' || !category.label.trim() || category.label.length > 40 || ids.has(category.id)) return false;
    ids.add(category.id);
  }
  return value.items.every(item => item && ids.has(item.category) && typeof item.image === 'string' && item.image.length < 2048 && (item.image.startsWith('assets/') || item.image.startsWith('https://')) && typeof item.alt === 'string' && item.alt.length <= 180 && typeof item.caption === 'string' && item.caption.length <= 100 && (!item.className || /^gallery-item(?: [a-z0-9-]+)*$/.test(item.className)));
}

export async function saveCatalog(catalog) {
  await put(catalogPath, JSON.stringify(catalog), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json; charset=utf-8', cacheControlMaxAge: 0 });
}

export { cookieName };
