# Bệ Phóng

Nền tảng kết nối startup giai đoạn sớm với nhà đầu tư thiên thần, quỹ, đồng sáng lập, nhân sự sớm và chương trình ươm tạo.

Mở `index.html` trong trình duyệt là chạy, không cần cài đặt hay build.

## Tính năng
- **Tổng quan**: bậc thang giai đoạn (Ý tưởng → Series A) với số startup mỗi bậc, gợi ý ghép đôi, hạn nộp sắp tới, mức sẵn sàng gọi vốn.
- **Startup**: duyệt, lọc theo lĩnh vực / giai đoạn / nhu cầu / khu vực, bình chọn, lưu, liên hệ, đăng startup mới.
- **Nhà đầu tư**: angel, VC, syndicate, accelerator; điểm phù hợp theo lĩnh vực, giai đoạn, ticket, khu vực, kèm lý do.
- **Đồng sáng lập**: hồ sơ người tìm đội theo vai trò, kỹ năng, mức cam kết; xếp theo kỹ năng startup đang thiếu.
- **Ghép đôi** ba chiều: nhà sáng lập ↔ nhà đầu tư và đồng đội; nhà đầu tư ↔ deal flow; người tìm đội ↔ startup.
- **Gọi vốn**: pipeline kanban (Quan tâm → Chốt), kéo thả hoặc nút mũi tên, theo dõi tiến độ so với mục tiêu vòng gọi.
- **Chương trình**: ươm tạo, cuộc thi, pitch night, đếm ngược hạn nộp, gắn nhãn "Hợp với bạn".
- **Hộp thư**: mẫu tin nhắn tự điền theo hồ sơ (bản demo, chưa gửi thật).
- **Hồ sơ**: chọn vai trò, khẩu vị đầu tư hoặc kỹ năng; danh sách 8 bước sẵn sàng gọi vốn.

Dữ liệu hiện có là dữ liệu mẫu hư cấu; dữ liệu người dùng lưu trong `localStorage`.

## Bước tiếp theo để thành sản phẩm thật
1. Backend + đăng nhập (ví dụ Supabase/Firebase) để dữ liệu dùng chung giữa người dùng.
2. Xác minh nhà đầu tư và nhà sáng lập (LinkedIn, giấy phép kinh doanh).
3. Nhắn tin thật, thông báo email/Zalo, cơ chế intro có đồng ý hai phía.
4. Phòng dữ liệu (data room) và chia sẻ deck có theo dõi lượt xem.
