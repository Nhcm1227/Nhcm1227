// Máy chủ chạy thử trên máy cá nhân. Trên Vercel không dùng file này (Vercel tự chạy các file trong ./api).
// Chạy: npm install, đặt biến môi trường (xem .env.example), rồi npm start → http://localhost:3000
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(DIR, 'public');
const PORT = Number(process.env.PORT) || 3000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const API = new Set(['auth', 'me', 'test', 'attempt', 'practice', 'checkout', 'sepay-webhook', 'tutor']);

http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  const m = pathname.match(/^\/api\/([a-z-]+)$/);
  if (m && API.has(m[1])) {
    const mod = await import(`./api/${m[1]}.js`);
    return mod.default(req, res);
  }
  let p = decodeURIComponent(pathname);
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404); res.end('Not found'); }
}).listen(PORT, () => console.log(`SATedu đang chạy tại http://localhost:${PORT}`));
