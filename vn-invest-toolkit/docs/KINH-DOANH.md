# Kế hoạch bán VN Invest Toolkit

Tài liệu này giúp bạn biến công cụ thành sản phẩm bán được. Hãy đọc kỹ phần **pháp lý** trước khi bán.

## 1. Bạn đang bán cái gì

Không bán "lợi nhuận". Hãy bán **sự kỷ luật và sự rõ ràng**:

- Biết chính xác mình đang lãi hay lỗ bao nhiêu, sau khi đã trừ phí và thuế.
- Không bao giờ mua quá tay, vì công cụ tính sẵn khối lượng theo mức rủi ro.
- Biết kiểu giao dịch nào của mình thật sự kiếm ra tiền, nhờ thống kê theo nhãn.
- Thử chiến lược trên dữ liệu quá khứ trước khi bỏ tiền thật.
- Dữ liệu nằm trên máy người dùng, không ai đọc được.

**Khách hàng mục tiêu** là nhà đầu tư mới (F0) và nhà đầu tư cá nhân đang ghi chép bằng Excel hoặc ghi chú điện thoại. Họ thường bị lỗ vì mua quá tay, không cắt lỗ và không biết mình sai ở đâu.

## 2. Ba cách kiếm tiền (từ dễ đến khó)

| Cách | Làm thế nào | Giá gợi ý | Ưu / nhược |
|---|---|---|---|
| **A. Bán gói file** | Nén thư mục thành `.zip`, khách chuyển khoản rồi bạn gửi link tải | 99.000 – 249.000đ, trả một lần | Làm được ngay. Nhược điểm: dễ bị chia sẻ lại |
| **B. Miễn phí + bản Pro** | Đưa bản cơ bản lên web miễn phí để thu hút người dùng. Bản Pro thêm đồng bộ nhiều thiết bị, cảnh báo giá qua Telegram/Zalo, nhiều danh mục | 49.000 – 99.000đ/tháng | Thu nhập đều hàng tháng, khó sao chép. Cần làm thêm máy chủ, đăng nhập và thanh toán |
| **C. Dịch vụ tuỳ biến** | Làm riêng cho câu lạc bộ đầu tư hoặc người có nhiều học viên: gắn logo, thêm chiến lược backtest riêng | 1 – 5 triệu đồng/dự án | Giá trị mỗi đơn cao. Tốn thời gian |

**Khuyến nghị:** bắt đầu bằng **A** để có những khách hàng đầu tiên và nghe phản hồi. Sau khi có vài chục người dùng thật thì làm **B**.

Lưu ý: mã nguồn hiện nằm trong repo GitHub công khai, **ai cũng tải về được**. Nếu muốn bán, hãy chuyển sang repo riêng tư (private).

## 3. Kênh bán

- **Nhóm Facebook và Zalo về chứng khoán:** chia sẻ hữu ích, ví dụ "Mình tự làm công cụ tính khối lượng theo rủi ro, ai cần thì dùng thử". Không spam.
- **TikTok hoặc YouTube Shorts:** video 30–60 giây. Ví dụ: "Mua FPT bao nhiêu cổ là vừa?", "Chiến lược cắt MA có thắng mua & giữ không?" (dùng backtest để minh hoạ). Ghi rõ là dữ liệu quá khứ.
- **Trang bán hàng:** có thể đăng miễn phí lên GitHub Pages, Vercel hoặc Netlify. Kèm bản demo dùng thử và nút thanh toán bằng mã VietQR.
- **Quà tặng kèm:** file Excel hoặc PDF "10 quy tắc quản lý vốn", dùng để thu thập email khách hàng (phải có sự đồng ý của họ).

## 4. Pháp lý: bắt buộc đọc

1. **Không tư vấn đầu tư.** Theo Luật Chứng khoán 2019, *tư vấn đầu tư chứng khoán* là nghiệp vụ chỉ công ty có giấy phép mới được làm. Vì vậy:
   - Công cụ chỉ **tính toán và ghi chép**. Không thêm tính năng kiểu "mã nên mua hôm nay" hay "khuyến nghị mua/bán".
   - Quảng cáo **không được hứa lãi**, không "cam kết lợi nhuận", không "tỷ lệ thắng 90%".
   - Luôn giữ dòng miễn trừ trách nhiệm (đã có sẵn ở cuối trang).
2. **Dữ liệu cá nhân (Nghị định 13/2023/NĐ-CP).** Hiện dữ liệu chỉ nằm trên máy người dùng, đây là một điểm cộng. Nếu sau này làm bản có máy chủ (cách B), bạn cần chính sách bảo mật và phải xin sự đồng ý của người dùng.
3. **Dữ liệu giá.** Không tự ý lấy dữ liệu từ API nội bộ của các công ty chứng khoán để bán lại, vì thường vi phạm điều khoản sử dụng của họ. Muốn có giá trực tuyến thì mua gói dữ liệu từ nhà cung cấp có giấy phép, hoặc để người dùng tự nhập hay tự tải CSV như hiện tại.
4. **Thuế và kinh doanh.** Bán sản phẩm số là hoạt động kinh doanh, cần tìm hiểu nghĩa vụ thuế cá nhân kinh doanh online. Nếu bạn chưa đủ 18 tuổi, hãy nhờ bố mẹ hoặc người giám hộ đứng tên khi nhận thanh toán và ký thoả thuận.
5. **Tên và thương hiệu.** Không dùng logo hoặc tên của SSI, VNDirect hay HOSE theo cách khiến người khác hiểu nhầm là sản phẩm chính thức của họ.

## 5. Lộ trình nâng cấp để tăng giá trị

- [ ] Biến thành ứng dụng cài được trên điện thoại (PWA), chạy cả khi không có mạng
- [ ] Nhiều danh mục (ví dụ: dài hạn và lướt sóng)
- [ ] Nhập lịch sử lệnh từ file sao kê của công ty chứng khoán
- [ ] Cổ tức bằng cổ phiếu và quyền mua (điều chỉnh giá vốn)
- [ ] Trừ ngày nghỉ lễ khi tính T+2
- [ ] Thêm chiến lược backtest (MACD, Bollinger) và backtest nhiều mã cùng lúc
- [ ] Bản Pro: đăng nhập, đồng bộ dữ liệu, cảnh báo giá qua Telegram hoặc Zalo
- [ ] Mã kích hoạt bản quyền (chỉ thật sự hiệu quả khi có máy chủ kiểm tra)

## 6. Trước khi bán: danh sách kiểm tra

- [ ] Tự dùng thật ít nhất 2–4 tuần, ghi mọi lệnh và sửa những chỗ bất tiện
- [ ] Đối chiếu phí, thuế, bước giá và biên độ với quy định mới nhất
- [ ] Nhờ 5–10 người dùng thử miễn phí để lấy phản hồi (xin phép trước khi trích dẫn ý kiến của họ; không tự bịa đánh giá)
- [ ] Chuẩn bị trang bán hàng, video demo, hướng dẫn cài đặt và cách liên hệ hỗ trợ
- [ ] Chuyển mã nguồn sang repo riêng tư
