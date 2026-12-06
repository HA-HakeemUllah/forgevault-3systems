import fs from 'fs/promises';
import { createReadStream } from 'fs';
import path from 'path';
import crypto from 'crypto';

// Files live OUTSIDE any public folder; nobody can fetch them without going through the shop's /api/download.
// For production on several servers, replace these 4 functions with S3 / Cloudflare R2 calls.
// Apps run from apps/<name>, so the project root is two levels up. All three apps MUST use the same folder.
const PROJECT_ROOT = path.resolve(process.cwd(), '../..');
const ROOT = path.resolve(PROJECT_ROOT, process.env.STORAGE_DIR || 'storage');

function safePath(key) {
  const full = path.resolve(ROOT, key);
  if (!full.startsWith(ROOT + path.sep)) throw new Error('Invalid storage key');
  return full;
}

export async function saveProductFile(productId, buffer) {
  const key = `products/${productId}/${crypto.randomBytes(12).toString('hex')}.zip`;
  const full = safePath(key);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, buffer);
  return key;
}

export async function deleteFile(key) {
  if (!key) return;
  try {
    await fs.unlink(safePath(key));
  } catch {
    /* already gone */
  }
}

export async function statFile(key) {
  return fs.stat(safePath(key));
}

export function streamFile(key) {
  return createReadStream(safePath(key));
}
