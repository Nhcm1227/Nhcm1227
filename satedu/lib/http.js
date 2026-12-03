// Tiện ích HTTP dùng chung, chạy được cả trên Vercel Functions và máy chủ local (server.js).

export function send(res, status, obj, headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(obj));
}

export function query(req) {
  return Object.fromEntries(new URL(req.url, 'http://x').searchParams);
}

// Đọc JSON body. Bắt buộc Content-Type JSON để chặn form giả mạo từ trang khác (CSRF).
export async function readJson(req, { requireJsonType = true, limit = 100_000 } = {}) {
  if (requireJsonType && !String(req.headers['content-type'] || '').includes('application/json')) {
    throw Object.assign(new Error('Content-Type must be application/json'), { status: 415 });
  }
  if (req.body !== undefined && req.body !== null && typeof req.body !== 'string' && !Buffer.isBuffer(req.body)) return req.body;
  let raw = req.body !== undefined && req.body !== null ? String(req.body) : '';
  if (!raw) {
    raw = await new Promise((resolve, reject) => {
      let d = '';
      req.on('data', (c) => { d += c; if (d.length > limit) { reject(Object.assign(new Error('Body too large'), { status: 413 })); req.destroy(); } });
      req.on('end', () => resolve(d));
      req.on('error', reject);
    });
  }
  try { return raw ? JSON.parse(raw) : {}; } catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }); }
}

export function parseCookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach((p) => {
    const i = p.indexOf('='); if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

// Bọc handler: bắt lỗi chung, trả JSON thống nhất.
export function handler(fn) {
  return async (req, res) => {
    try { await fn(req, res); } catch (err) {
      if (err.status) return send(res, err.status, { error: err.publicMessage || err.message });
      console.error(err);
      send(res, 500, { error: 'Lỗi máy chủ, vui lòng thử lại.' });
    }
  };
}

export const fail = (status, publicMessage) => Object.assign(new Error(publicMessage), { status, publicMessage });
