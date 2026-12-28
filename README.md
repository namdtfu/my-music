# Mây Music

[Mở ứng dụng trên GitHub Pages](https://namdtfu.github.io/my-music/)

Mỗi lần đẩy lên `main`, GitHub Actions kiểm tra JavaScript và dữ liệu, tạo thư mục tĩnh `dist` rồi triển khai lên Pages. Pull request chỉ chạy kiểm tra. Có thể chạy thủ công trong Actions → Deploy Mây Music. Lịch hằng ngày cập nhật bảng nhạc nếu nguồn Kworb khả dụng.

## Phát triển

Dùng Node.js 22. Chạy `node build.mjs && node test.mjs`, sau đó `python3 -m http.server 8080 --directory dist`. Mã giao diện ở `web/`. Worker cũ không nằm trong bản xuất bản.

## Dữ liệu

Bản GitHub Pages lưu bài yêu thích và khóa YouTube trong trình duyệt. Các tệp nhạc ngoại tuyến nằm trong IndexedDB. Khi xóa dữ liệu trang, bạn sẽ mất các bản lưu cục bộ. Chỉ dùng thiết bị riêng. Các trang chung origin namdtfu.github.io có thể truy cập cùng bộ nhớ trình duyệt.

Chỉ dùng khóa trình duyệt đã giới hạn cho YouTube Data API v3 và website `https://namdtfu.github.io/*`. Không commit khóa hay dữ liệu cá nhân. Video YouTube phát bằng trình phát chính thức. Tính năng tải chỉ áp dụng cho tệp được phép tải.

## Đồng bộ tùy chọn

Chạy migration `supabase/music.sql` một lần trên dự án được chọn. Đặt biến Actions `MAY_URL` và `MAY_PUBLIC` thành URL Supabase và khóa công khai sb_publishable_. Không dùng service role. Bản dựng cục bộ cần hai biến môi trường tương tự.

Chọn Đồng bộ → Tạo thư viện đồng bộ. Lưu mã ghép nối ở nơi riêng tư và nhập mã đó trên máy thứ hai. Mã được giữ trong trình duyệt và cho phép giải mã cả thư viện lẫn khóa YouTube. Không thể khôi phục thư viện nếu mất mã trên mọi máy. Tệp tải ngoại tuyến luôn lưu riêng từng máy. Dữ liệu từ website cũ không tự chuyển sang GitHub Pages.

## Ghép nối bằng QR

Áp dụng `supabase/qr.sql` sau `supabase/music.sql`. Máy đã đồng bộ chọn Đồng bộ → Hiện mã QR. Dùng Camera điện thoại quét, mở liên kết và xác nhận Kết nối. Mã dùng một lần trong 3 phút. Đóng hộp thoại sẽ yêu cầu hủy mã. Sau khi ghép nối, thiết bị có quyền truy cập lâu dài nên không chia sẻ mã hoặc ảnh chụp.

Mã QR được tạo tại chỗ bằng qrcode-generator 2.0.4 của Kazuhiko Arase (MIT). Phần sau dấu # chứa mã tạm thời và được xóa khỏi thanh địa chỉ khi mở trang. Supabase chỉ nhận bản mã của thông tin ghép nối. Bản ghi hết hạn được dọn khi có yêu cầu tiếp theo.
