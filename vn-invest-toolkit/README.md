# VN Invest Toolkit

VN Invest Toolkit là bộ công cụ cho nhà đầu tư chứng khoán Việt Nam. Nó chạy hoàn toàn trong trình duyệt, không cần cài đặt hay máy chủ, và không gửi dữ liệu đi đâu cả.

> Đây là công cụ ghi chép và tính toán, **không phải tư vấn đầu tư**. Công cụ không dự đoán giá và không đảm bảo lợi nhuận. Nó giúp bạn có kỷ luật hơn và ít mất tiền vì quyết định cảm tính.

## Tính năng

| Mục | Làm được gì |
|---|---|
| **Tổng quan** | Tài sản ròng (NAV), lãi/lỗ đã chốt và chưa chốt, cổ tức, tiền mặt, phí và thuế đã trả, đường vốn, phân bổ tài sản. Tự cảnh báo khi giá chạm cắt lỗ hoặc mục tiêu, khi một mã vượt tỷ trọng cho phép, khi chưa đặt cắt lỗ, khi thua nhiều lệnh liên tiếp. |
| **Danh mục** | Giá vốn bình quân đã gồm phí. Cột khối lượng **được bán theo T+2**. Sửa giá, cắt lỗ, chốt lời ngay trong bảng. Có danh sách theo dõi kèm cảnh báo giá và trần/sàn. |
| **Nhật ký lệnh** | Ghi lệnh mua, bán, cổ tức tiền, nạp và rút tiền. Mỗi lệnh có nhãn chiến lược và lý do. Thống kê tỷ lệ thắng, hệ số lợi nhuận, kỳ vọng mỗi lệnh, sụt giảm lớn nhất, chuỗi thua, hiệu quả theo từng nhãn và từng mã. Xuất ra CSV (mở bằng Excel). |
| **Tính khối lượng** | Tính số cổ phiếu nên mua theo % rủi ro chấp nhận, đã gồm phí và thuế. Khối lượng làm tròn lô 100. Kiểm tra **bước giá** và **biên độ trần/sàn** HOSE ±7%, HNX ±10%, UPCoM ±15%. Hiện tỷ lệ lời:lỗ và tỷ lệ thắng tối thiểu cần có. Ghi thẳng lệnh vào nhật ký bằng một nút bấm. |
| **Backtest** | Có 3 chiến lược: giao cắt MA, RSI, phá đỉnh Donchian. Tín hiệu tính ở giá đóng cửa, khớp lệnh ở giá mở cửa phiên sau nên không "nhìn trước tương lai". Kết quả đã trừ phí và thuế, có chờ cổ phiếu về T+2, có cắt lỗ và chốt lời. So sánh với chiến lược mua & giữ. Có tính năng quét tham số kèm cảnh báo quá khớp. Nhập được CSV tiêu đề tiếng Việt hoặc tiếng Anh. |
| **Cài đặt** | Chỉnh biểu phí và thuế. Sao lưu và khôi phục bằng file JSON. Nạp dữ liệu mẫu hoặc xoá dữ liệu. |

## Cách dùng

1. Mở file `index.html` bằng Chrome, Edge, Firefox hoặc Safari.
2. Lần đầu mở, công cụ hiện **dữ liệu mẫu** để bạn xem thử. Bấm **"Xoá mẫu, bắt đầu dùng thật"**, nhập vốn ban đầu ở **Cài đặt**, rồi ghi lệnh ở **Nhật ký lệnh**.
3. Cập nhật giá cuối phiên bằng nút **"Cập nhật giá nhanh"**. Dán theo dạng `FPT 46.8, HPG 20`.
4. **Sao lưu định kỳ** ở mục Cài đặt. Dữ liệu chỉ nằm trong trình duyệt nên sẽ mất nếu bạn xoá lịch sử duyệt web.

Muốn thử backtest với file CSV thì dùng `samples/du-lieu-gia-lap-DEMO.csv`. File này là **dữ liệu giả lập**, không phải giá thật.

## Dùng ngay trên trang bảng giá (tiện ích Chrome / Edge / Cốc Cốc)

Thư mục này cũng là một **tiện ích trình duyệt**. Khi mở **iboard.ssi.com.vn**, góc phải dưới trang sẽ có nút **VN**. Bấm vào để mở bảng nổi:

- **Tính khối lượng ngay trên bảng giá:** bấm vào một dòng mã. Công cụ tự điền mã, giá khớp, trần/sàn/tham chiếu và gợi ý mức cắt lỗ 7%, rồi tính ngay số cổ phiếu nên mua.
- **Quét bảng giá:** đọc giá của các mã đang hiện trên màn hình. Bấm **"Lưu vào bộ công cụ"** để cập nhật giá vào danh mục.
- **Mở bộ công cụ đầy đủ:** mở trong một tab riêng. Dữ liệu được lưu trong tiện ích.

Cài đặt (chế độ nhà phát triển):

1. Mở `chrome://extensions` (Edge: `edge://extensions`).
2. Bật **Chế độ dành cho nhà phát triển** (Developer mode).
3. Bấm **Tải tiện ích đã giải nén** (Load unpacked) và chọn thư mục `vn-invest-toolkit`.

Lưu ý:
- Tiện ích chỉ **đọc nội dung đang hiển thị** trên màn hình của bạn. Nó **không đặt lệnh**, không đọc mật khẩu và không gửi dữ liệu đi đâu.
- Bộ đọc bảng giá dựa trên bố cục cột của SSI iBoard: Mã, Trần, Sàn, TC, Phiên, 3 bước giá mua, Giá khớp…
- Mỗi dòng đọc được đều được tự kiểm tra (sàn < TC < trần, đúng biên độ, giá khớp nằm trong biên độ). Dòng nào sai sẽ bị bỏ qua.
- Nếu SSI đổi giao diện, chức năng quét có thể ngừng hoạt động. Khi đó vẫn dùng được "Cập nhật giá nhanh".
- Dữ liệu của bản tiện ích tách riêng với bản mở bằng file `index.html`. Dùng Sao lưu/Khôi phục để chuyển dữ liệu qua lại.

## Quy ước

- Giá tính bằng **nghìn đồng**, giống bảng giá: 46.80 = 46.800đ. Tiền tính bằng **đồng**.
- Phí mặc định: mua 0,15%, bán 0,15%. Thuế bán 0,1%. Hãy sửa theo biểu phí của công ty chứng khoán bạn dùng.
- Bước giá HOSE: dưới 10 là 0.01, từ 10 đến dưới 50 là 0.05, từ 50 trở lên là 0.1. HNX và UPCoM: 0.1.
- T+2 được tính theo ngày làm việc, **chưa trừ ngày lễ**.
- Quy định có thể thay đổi. Hãy đối chiếu với quy định hiện hành.

## Cấu trúc mã nguồn

```
index.html        giao diện (6 màn hình)
css/app.css       giao diện sáng và tối, hiển thị tốt trên điện thoại
js/core.js        toàn bộ phần tính toán, không phụ thuộc giao diện
js/charts.js      biểu đồ SVG tự viết, không dùng thư viện ngoài
js/app.js         điều khiển giao diện và lưu dữ liệu (localStorage)
manifest.json     khai báo tiện ích trình duyệt
extension/        bảng nổi gắn trên trang bảng giá + mở bộ công cụ
tests/            kiểm thử phần tính toán
samples/          dữ liệu giá giả lập để thử backtest
docs/KINH-DOANH.md  kế hoạch bán sản phẩm
```

Chạy kiểm thử (cần Node.js 18 trở lên):

```bash
node --test tests/core.test.js
```
