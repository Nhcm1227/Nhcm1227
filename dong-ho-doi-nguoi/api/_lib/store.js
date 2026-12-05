// JSON document store.
// On Vercel: private Vercel Blob, uncached reads, ETag-conditional writes so concurrent requests never clobber each other.
// Locally: files under DATA_DIR.
// Every document is encrypted with AES-256-GCM when DATA_KEY (32 bytes, base64) is set.
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export class Conflict extends Error {}

export const usingBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;
let blobMod;
const blob = async () => (blobMod ||= await import('@vercel/blob'));
const DIR = () => process.env.DATA_DIR || path.join(process.cwd(), '.data');
const etagOf = (s) => crypto.createHash('sha1').update(s).digest('hex');

const PREFIX = 'enc:v1:';
function key() {
  const k = process.env.DATA_KEY;
  if (!k) return null;
  const b = Buffer.from(k, 'base64');
  if (b.length !== 32) throw new Error('DATA_KEY must be 32 bytes, base64');
  return b;
}
export function seal(text) {
  const k = key();
  if (!k) return text;
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', k, iv);
  const body = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return PREFIX + Buffer.concat([iv, c.getAuthTag(), body]).toString('base64');
}
export function open(text) {
  if (!text.startsWith(PREFIX)) return text; // documents written before encryption was switched on
  const k = key();
  if (!k) throw new Error('Encrypted data found but DATA_KEY is not set');
  const raw = Buffer.from(text.slice(PREFIX.length), 'base64');
  const d = crypto.createDecipheriv('aes-256-gcm', k, raw.subarray(0, 12));
  d.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString('utf8');
}

function safe(p) {
  if (!/^[a-z0-9/_.-]+$/i.test(p) || p.includes('..')) throw new Error('Bad path ' + p);
  return p;
}

export async function getDoc(p) {
  safe(p);
  if (usingBlob()) {
    const { get } = await blob();
    const r = await get(p, { access: 'private', useCache: false });
    if (!r || r.statusCode !== 200) return null;
    const text = await new Response(r.stream).text();
    return { data: JSON.parse(open(text)), etag: r.blob.etag };
  }
  try {
    const text = await fs.readFile(path.join(DIR(), p), 'utf8');
    return { data: JSON.parse(open(text)), etag: etagOf(text) };
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
}

// create: write only if absent. etag: write only if nobody changed it since it was read.
export async function putDoc(p, data, { etag, create } = {}) {
  safe(p);
  const text = seal(JSON.stringify(data));
  if (usingBlob()) {
    const { put, BlobPreconditionFailedError, BlobError } = await blob();
    const opts = { access: 'private', contentType: 'text/plain', addRandomSuffix: false, cacheControlMaxAge: 60 };
    if (etag) opts.ifMatch = etag;
    else if (!create) opts.allowOverwrite = true;
    try {
      await put(p, text, opts);
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError) throw new Conflict(p);
      if (create && e instanceof BlobError && /exist/i.test(e.message)) throw new Conflict(p);
      throw e;
    }
    return;
  }
  const file = path.join(DIR(), p);
  await fs.mkdir(path.dirname(file), { recursive: true });
  if (create) {
    try { await fs.writeFile(file, text, { flag: 'wx' }); } catch (e) {
      if (e.code === 'EEXIST') throw new Conflict(p);
      throw e;
    }
    return;
  }
  if (etag) {
    const cur = await getDoc(p);
    if (!cur || cur.etag !== etag) throw new Conflict(p);
  }
  await fs.writeFile(file, text);
}

// Read, modify, write; retries when someone else wrote in between.
// fn returning undefined means nothing to write.
export async function updateDoc(p, fn, { create = false } = {}) {
  for (let i = 0; i < 6; i++) {
    const cur = await getDoc(p);
    if (!cur && !create) return null;
    const next = await fn(cur ? structuredClone(cur.data) : null);
    if (next === undefined) return cur ? cur.data : null;
    try {
      await putDoc(p, next, cur ? { etag: cur.etag } : { create: true });
      return next;
    } catch (e) {
      if (!(e instanceof Conflict)) throw e;
      await new Promise((r) => setTimeout(r, 30 + Math.random() * 120));
    }
  }
  throw new Error('Too many concurrent writes to ' + p);
}

export async function listPaths(prefix) {
  safe(prefix);
  if (usingBlob()) {
    const { list } = await blob();
    const out = [];
    let cursor;
    do {
      const r = await list({ prefix, cursor, limit: 1000 });
      r.blobs.forEach((b) => out.push(b.pathname));
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    return out;
  }
  const dir = path.join(DIR(), prefix);
  try {
    return (await fs.readdir(dir)).filter((f) => f.endsWith('.json')).map((f) => prefix + f);
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
}

export async function getMany(paths, concurrency = 8) {
  const out = new Array(paths.length);
  let i = 0;
  async function worker() {
    while (i < paths.length) {
      const k = i++;
      const d = await getDoc(paths[k]);
      out[k] = d ? d.data : null;
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, paths.length) }, worker));
  return out.filter(Boolean);
}

export async function delDoc(p) {
  safe(p);
  if (usingBlob()) {
    const { del } = await blob();
    await del(p);
    return;
  }
  try { await fs.unlink(path.join(DIR(), p)); } catch (e) { if (e.code !== 'ENOENT') throw e; }
}
