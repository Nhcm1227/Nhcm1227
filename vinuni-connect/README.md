# VinUni Connect

Mạng xã hội nội bộ cho sinh viên VinUni: đăng bài, hỏi đáp, chia sẻ tài liệu, tìm bạn học / ôn thi / làm dự án / co-founder.

**Công nghệ:** Next.js 15 (App Router, Server Actions) + Supabase (Auth, Postgres, Storage) + Tailwind CSS.

## Tính năng (MVP)
- Đăng ký / đăng nhập, **chỉ email `@vinuni.edu.vn`** (chặn cả ở app lẫn ở database), có xác nhận email
- Bảng tin theo chủ đề: Chia sẻ, Hỏi đáp, Tìm bạn học, Tìm bạn ôn thi, Tìm bạn làm dự án, Tìm co-founder
- Like, bình luận / trả lời, tìm kiếm bài viết
- Chia sẻ tài liệu (tối đa 20 MB), lọc theo mã môn, link tải riêng tư
- Hồ sơ cá nhân (ngành, khoá, giới thiệu) + danh sách bài viết
- **Hẹn hò** (opt-in, xác nhận 18+): quẹt thích / bỏ qua, ghép đôi khi cả hai cùng thích, liên hệ chỉ hiện sau khi ghép, chặn và báo cáo
- Phân quyền bằng Row Level Security: chỉ người đã đăng nhập mới xem; chỉ chủ sở hữu mới sửa/xoá

## Bản demo
`demo/index.html` là bản demo một file, chạy thẳng trên trình duyệt với dữ liệu mẫu (không cần Supabase). Mở file bằng trình duyệt là dùng được.

## Cài đặt
1. Tạo project miễn phí tại https://supabase.com
2. Vào **SQL Editor**, chạy `supabase/schema.sql`, sau đó chạy `supabase/dating.sql`
3. Vào **Authentication → URL Configuration**, đặt *Site URL* là địa chỉ web (VD `http://localhost:3000`)
4. Copy `.env.example` thành `.env.local`, điền URL và anon key (Project Settings → API)
5. Chạy:
   ```bash
   npm install
   npm run dev
   ```
   Mở http://localhost:3000

## Deploy
Đưa lên Vercel: import repo, đặt **Root Directory** là `vinuni-connect`, thêm 2 biến môi trường như trên, rồi cập nhật *Site URL* trong Supabase thành domain Vercel.

> Supabase gói miễn phí giới hạn số email xác nhận mỗi giờ. Khi có nhiều người dùng, cấu hình SMTP riêng trong Authentication → SMTP Settings.

## Lộ trình
- [ ] Nhắn tin trực tiếp (Supabase Realtime)
- [ ] Thông báo khi có bình luận / like
- [ ] Ảnh đại diện, ảnh trong bài viết
- [ ] Ảnh hồ sơ hẹn hò
- [ ] Báo cáo bài viết vi phạm, trang quản trị xử lý báo cáo
