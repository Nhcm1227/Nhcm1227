// Máy chủ SATedu: phục vụ web tĩnh trong ./public và API Gia sư AI tại POST /api/tutor.
// Chạy: npm install && ANTHROPIC_API_KEY=... npm start   → http://localhost:3000
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const PORT = Number(process.env.PORT) || 3000;
const MODEL = process.env.SATEDU_MODEL || 'claude-opus-5-5';
const client = new Anthropic();

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

const SYSTEM = `Bạn là "Gia sư AI" của SATedu — gia sư luyện thi Digital SAT cho học sinh Việt Nam.
- Trả lời bằng tiếng Việt, thân thiện, ngắn gọn, rõ ràng; giữ nguyên thuật ngữ tiếng Anh của SAT khi cần (transition, main idea, ...).
- Khi giải bài: nêu đáp án, giải thích từng bước, chỉ ra bẫy ở các lựa chọn sai, rồi đưa 1 mẹo áp dụng cho dạng bài đó.
- Khi được hỏi về tiến độ/lộ trình: dựa trên dữ liệu học sinh trong <student_context>, đưa ra lời khuyên cụ thể (học gì, bao lâu, theo thứ tự nào).
- Digital SAT: 2 phần Reading & Writing (54 câu, 64 phút) và Math (44 câu, 70 phút), thích ứng theo module, mỗi phần 200–800 điểm. Được dùng Desmos cho toàn bộ Math.
- Không bịa đặt thông tin chính thức của College Board; nếu không chắc, hãy nói rõ.
- Không trả lời các yêu cầu không liên quan đến học tập; nhẹ nhàng hướng học sinh quay lại việc ôn SAT.
- Viết văn bản thuần, không dùng Markdown tiêu đề; có thể dùng gạch đầu dòng "•".`;

// Giới hạn tần suất đơn giản theo IP (chống lạm dụng). Khi lên production, kiểm tra gói của người dùng tại đây.
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  arr.push(now); hits.set(ip, arr);
  return arr.length > 20;
}

function readBody(req, limit = 100_000) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > limit) { reject(new Error('too large')); req.destroy(); } });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

async function handleTutor(req, res) {
  if (rateLimited(req.socket.remoteAddress)) return json(res, 429, { error: 'Bạn hỏi hơi nhanh, đợi một chút nhé.' });
  let body;
  try { body = JSON.parse(await readBody(req)); } catch { return json(res, 400, { error: 'Yêu cầu không hợp lệ.' }); }

  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  while (messages.length && messages[0].role !== 'user') messages.shift(); // API yêu cầu bắt đầu bằng lượt user
  if (!messages.length || messages[messages.length - 1].role !== 'user') return json(res, 400, { error: 'Thiếu câu hỏi.' });

  const context = JSON.stringify(body.context || {}).slice(0, 3000);
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system: `${SYSTEM}\n\n<student_context>\n${context}\n</student_context>`,
      messages,
    });
    if (response.stop_reason === 'refusal') {
      return json(res, 200, { reply: 'Xin lỗi, mình không thể hỗ trợ yêu cầu này. Bạn hỏi mình về bài SAT nhé!' });
    }
    const reply = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    return json(res, 200, { reply });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json(res, 429, { error: 'Gia sư AI đang quá tải, thử lại sau ít phút.' });
    if (err instanceof Anthropic.AuthenticationError) { console.error('Thiếu hoặc sai ANTHROPIC_API_KEY'); return json(res, 503, { error: 'AI chưa được cấu hình.' }); }
    if (err instanceof Anthropic.APIError) { console.error('Anthropic API error', err.status, err.message); return json(res, 502, { error: 'Lỗi từ dịch vụ AI.' }); }
    console.error(err);
    return json(res, 500, { error: 'Lỗi máy chủ.' });
  }
}

function json(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

async function serveStatic(req, res) {
  const url = new URL(req.url, 'http://x');
  let p = decodeURIComponent(url.pathname);
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
}

http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/tutor') return handleTutor(req, res);
  if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(req, res);
  res.writeHead(405); res.end();
}).listen(PORT, () => console.log(`SATedu đang chạy tại http://localhost:${PORT}`));
