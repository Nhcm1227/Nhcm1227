// POST /api/tutor { messages: [{role, content}], context } → { reply }
import Anthropic from '@anthropic-ai/sdk';
import { sql } from '../lib/db.js';
import { handler, readJson, send, fail } from '../lib/http.js';
import { requireUser, isPremium } from '../lib/auth.js';
import { FREE_TUTOR_PER_DAY, PREMIUM_TUTOR_PER_DAY } from '../lib/plans.js';

const MODEL = process.env.SATEDU_MODEL || 'claude-opus-5-5';
let client;

const SYSTEM = `Bạn là "Gia sư AI" của SATedu — gia sư luyện thi Digital SAT cho học sinh Việt Nam.
- Trả lời bằng tiếng Việt, thân thiện, ngắn gọn, rõ ràng; giữ nguyên thuật ngữ tiếng Anh của SAT khi cần (transition, main idea, ...).
- Khi giải bài: nêu đáp án, giải thích từng bước, chỉ ra bẫy ở các lựa chọn sai, rồi đưa 1 mẹo áp dụng cho dạng bài đó.
- Khi được hỏi về tiến độ/lộ trình: dựa trên dữ liệu học sinh trong <student_context>, đưa ra lời khuyên cụ thể (học gì, bao lâu, theo thứ tự nào).
- Digital SAT: 2 phần Reading & Writing (54 câu, 64 phút) và Math (44 câu, 70 phút), thích ứng theo module, mỗi phần 200–800 điểm. Được dùng Desmos cho toàn bộ Math.
- Không bịa đặt thông tin chính thức của College Board; nếu không chắc, hãy nói rõ.
- Không trả lời các yêu cầu không liên quan đến học tập; nhẹ nhàng hướng học sinh quay lại việc ôn SAT.
- Viết văn bản thuần, không dùng Markdown tiêu đề; có thể dùng gạch đầu dòng "•".`;

export default handler(async (req, res) => {
  if (req.method !== 'POST') throw fail(405, 'Method not allowed');
  const user = await requireUser(req);
  const body = await readJson(req);
  const pro = isPremium(user);
  const limit = pro ? PREMIUM_TUTOR_PER_DAY : FREE_TUTOR_PER_DAY;

  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-12).map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  while (messages.length && messages[0].role !== 'user') messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== 'user') throw fail(400, 'Thiếu câu hỏi.');

  if (!process.env.ANTHROPIC_API_KEY) throw fail(503, 'Gia sư AI đang được cấu hình.');
  // Đếm lượt theo ngày giờ Việt Nam, kiểm tra ở máy chủ.
  const [{ count }] = await sql()`INSERT INTO tutor_usage (user_id, day, count)
    VALUES (${user.id}, (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, 1)
    ON CONFLICT (user_id, day) DO UPDATE SET count = tutor_usage.count + 1 RETURNING count`;
  if (count > limit) {
    throw fail(429, pro ? 'Bạn đã hỏi rất nhiều hôm nay, nghỉ ngơi một chút và quay lại vào ngày mai nhé!'
      : `Bạn đã dùng hết ${FREE_TUTOR_PER_DAY} lượt hỏi miễn phí hôm nay. Thuê Gia sư AI để hỏi không giới hạn nhé!`);
  }

  client ||= new Anthropic();
  const context = JSON.stringify(body.context || {}).slice(0, 3000);
  try {
    const r = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system: `${SYSTEM}\n\n<student_context>\n${context}\n</student_context>`,
      messages,
    });
    if (r.stop_reason === 'refusal') return send(res, 200, { reply: 'Xin lỗi, mình không thể hỗ trợ yêu cầu này. Bạn hỏi mình về bài SAT nhé!', remaining: limit - count });
    const reply = r.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    send(res, 200, { reply, remaining: pro ? null : limit - count });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) throw fail(429, 'Gia sư AI đang quá tải, thử lại sau ít phút.');
    if (err instanceof Anthropic.APIError) { console.error('Anthropic API error', err.status, err.message); throw fail(502, 'Lỗi từ dịch vụ AI, thử lại sau.'); }
    throw err;
  }
});
