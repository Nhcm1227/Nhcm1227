# SATedu — Luyện thi Digital SAT cùng Gia sư AI

Web luyện thi SAT có AI tính điểm, dự đoán điểm, phân tích điểm mạnh/yếu và lập lộ trình học cá nhân hóa.

## Tính năng
- **Kho đề** (`public/js/questions.js`): 48 câu gốc theo 8 domain của Digital SAT, chia thành 6 đề (8 câu, 12 phút). Đề 1–2 miễn phí, đề 3–6 cần gói Gia sư AI.
- **AI Engine** (`public/js/engine.js`): chấm điểm thang 200–800/phần, ước lượng mức thành thạo 8 kỹ năng (có trọng số độ khó, độ gần đây), dự đoán điểm kèm khoảng tin cậy, tính số giờ học/tuần và lịch học từng ngày.
- **Gia sư AI** (`server.js`): chat tiếng Việt qua Claude API, nhận kèm hồ sơ học tập của học sinh. Khi không có máy chủ, web tự dùng chế độ trả lời ngoại tuyến.
- **Mô hình kiếm tiền**: gói miễn phí (2 đề, 5 lượt hỏi AI/ngày, lộ trình tổng quan) → Gia sư AI 399.000đ/tháng hoặc 2.000.000đ/năm (mở toàn bộ kho đề, AI không giới hạn, lịch học chi tiết).

## Chạy
```bash
cd satedu
npm install
ANTHROPIC_API_KEY=sk-ant-... npm start   # http://localhost:3000
```
Chỉ xem giao diện (không có AI chat thật): mở `public/index.html` qua bất kỳ static server nào.

## Trước khi bán thật (việc còn lại)
1. **Thanh toán**: nút thanh toán hiện là demo. Cần tích hợp cổng thật (VNPay / MoMo / PayOS) và xác nhận qua webhook phía máy chủ.
2. **Tài khoản & dữ liệu**: hiện lưu trong `localStorage` của trình duyệt. Cần đăng nhập + cơ sở dữ liệu, và kiểm tra quyền gói PRO ở **máy chủ** (kể cả trong `/api/tutor`), vì kiểm tra phía trình duyệt có thể bị vượt qua.
3. **Mở rộng kho đề**: thêm câu vào `QUESTIONS` và khai báo đề trong `TESTS`. Nên có đề full-length 98 câu, thích ứng 2 module.
4. **Pháp lý**: SAT® là thương hiệu của College Board; không dùng logo/đề chính thức khi chưa được phép.
