import Busboy from 'busboy';
import { randomUUID } from 'node:crypto';
import { put } from '@vercel/blob';
import { hasSession, json, sameOrigin } from '../_lib.js';

export const config = { api: { bodyParser: false } };
const allowed = new Map([['image/jpeg','jpg'],['image/png','png'],['image/webp','webp'],['image/avif','avif']]);

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
  if (!sameOrigin(req)) return json(res, 403, { error: 'Request origin could not be verified.' });
  if (!hasSession(req)) return json(res, 401, { error: 'Your session expired. Sign in again.' });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return json(res, 503, { error: 'Vercel Blob is not configured for this project.' });
  let parser;
  try { parser = Busboy({ headers: req.headers, limits: { files: 1, fileSize: 4 * 1024 * 1024 } }); }
  catch { return json(res, 400, { error: 'Choose an image file to upload.' }); }

  const upload = new Promise((resolve, reject) => {
    let fileData = null, tooLarge = false, invalid = false;
    parser.on('file', (field, stream, info) => {
      const extension = allowed.get(info.mimeType);
      if (field !== 'image' || !extension) { invalid = true; stream.resume(); return; }
      const chunks = [];
      stream.on('limit', () => { tooLarge = true; });
      stream.on('data', chunk => chunks.push(chunk));
      stream.on('end', () => { fileData = { buffer: Buffer.concat(chunks), extension, mimeType: info.mimeType, filename: info.filename }; });
    });
    parser.on('error', reject);
    parser.on('finish', () => resolve({ fileData, tooLarge, invalid }));
    req.pipe(parser);
  });

  try {
    const { fileData, tooLarge, invalid } = await upload;
    if (tooLarge) return json(res, 413, { error: 'Images must be 4 MB or smaller. Resize the image and try again.' });
    if (invalid || !fileData?.buffer.length) return json(res, 400, { error: 'Use a JPEG, PNG, WebP, or AVIF image.' });
    const base = (fileData.filename || 'photograph').replace(/\.[^.]+$/, '').normalize('NFKD').replace(/[^a-zA-Z0-9-]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'photograph';
    const blob = await put(`portfolio-gallery/${randomUUID()}-${base}.${fileData.extension}`, fileData.buffer, { access: 'public', contentType: fileData.mimeType, addRandomSuffix: false });
    return json(res, 200, { url: blob.url, filename: fileData.filename });
  } catch (error) { console.error(error); return json(res, 500, { error: 'Upload failed. Check the Vercel Blob store connection.' }); }
}
