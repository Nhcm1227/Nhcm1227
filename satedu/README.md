# SATedu — Luyện thi Digital SAT cùng Gia sư AI

Web luyện thi SAT có tài khoản thật, chấm điểm và kiểm soát gói trả phí ở máy chủ, thanh toán tự động qua SePay (VietQR) và Gia sư AI (Claude).

## Kiến trúc
| Phần | Công nghệ |
|---|---|
| Giao diện | HTML/CSS/JS thuần trong `public/` (SPA) |
| API | Vercel Functions trong `api/` (8 endpoint) |
| Cơ sở dữ liệu | Postgres (Neon), bảng tự tạo khi chạy lần đầu (`lib/db.js`) |
| Đăng nhập | Google (Google Identity Services) + email/mật khẩu (scrypt), cookie HttpOnly |
| Thanh toán | SePay: QR chuyển khoản → webhook `/api/sepay-webhook` → tự mở gói |
| Gia sư AI | Claude API (`api/tutor.js`), giới hạn lượt hỏi theo ngày ở máy chủ |
| Kho đề | `lib/questions.js` — chỉ nằm ở máy chủ, đáp án không gửi xuống trình duyệt khi làm bài |

## Biến môi trường
Xem `.env.example`. Đặt trong Vercel → Project → Settings → Environment Variables, rồi **Redeploy**.

## Các bước bật web thật
1. **Cơ sở dữ liệu**: Vercel → project `satedu` → tab **Storage** → Create → **Neon** (gói Free) → Connect vào project. Vercel tự thêm `DATABASE_URL`.
2. **Đăng nhập Google**: console.cloud.google.com → APIs & Services → Credentials → Create OAuth client ID → *Web application*.
   Authorized JavaScript origins: `https://<tên-miền-của-bạn>` (VD `https://satedu.vercel.app`). Sao chép Client ID vào `GOOGLE_CLIENT_ID`.
   Màn hình OAuth consent: chọn *External*, điền tên app SATedu, email hỗ trợ, rồi **Publish app**.
3. **Gia sư AI**: console.anthropic.com → API Keys → tạo key → `ANTHROPIC_API_KEY`. Nên đặt hạn mức chi tiêu (spend limit) trong Console.
4. **SePay**: đăng ký sepay.vn → liên kết tài khoản ngân hàng nhận tiền → mục **Webhooks** → Thêm webhook:
   - URL: `https://<tên-miền>/api/sepay-webhook`
   - Sự kiện: tiền vào · Xác thực: **API Key**, tự đặt một chuỗi bí mật dài → dán cùng chuỗi vào `SEPAY_API_KEY`
   - Điền `SEPAY_BANK_ACCOUNT`, `SEPAY_BANK_NAME`, `SEPAY_ACCOUNT_HOLDER`.
   - Dùng chức năng gửi webhook thử của SePay, rồi tự chuyển khoản thật 1 lần với gói tháng để kiểm tra toàn bộ luồng trước khi mở bán.
5. **Tên miền riêng** (tùy chọn): mua `satedu.vn`/`.com`, thêm trong Vercel → Settings → Domains, rồi cập nhật lại URL ở Google và SePay.

## Chạy trên máy cá nhân
```bash
npm install
npm start      # cần các biến môi trường như .env.example; http://localhost:3000
```
Dùng Postgres thường thay vì Neon: `npm install pg` và đặt `DATABASE_DRIVER=pg`.

## Vận hành
- Xem đơn hàng/thanh toán: Neon Console → SQL Editor, `SELECT * FROM orders ORDER BY created_at DESC;`
- Đơn chuyển thiếu tiền có trạng thái `underpaid` — xử lý thủ công (hoàn tiền hoặc cộng gói bằng SQL).
- Cộng gói thủ công: `UPDATE users SET premium_until = now() + interval '30 days' WHERE email = '...';`
- Thêm đề: thêm câu vào `QUESTIONS`, khai báo trong `TESTS` (`lib/questions.js`), commit → Vercel tự triển khai.

## Lưu ý pháp lý
- Thu tiền thường xuyên từ khách hàng nên đăng ký hộ kinh doanh và kê khai thuế theo quy định.
- Cần Điều khoản sử dụng & Chính sách bảo mật (thu thập email, dữ liệu học tập của học sinh, nhiều em dưới 18 tuổi).
- SAT® là thương hiệu của College Board; không dùng logo hay đề thi chính thức khi chưa được phép.
