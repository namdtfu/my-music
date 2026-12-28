# Mây Music

Ứng dụng nghe nhạc trên điện thoại và máy tính. Mây hỗ trợ tìm kiếm YouTube, phát video bằng trình phát chính thức, đồng bộ bài yêu thích và lưu nhạc FreePD để nghe ngoại tuyến.

## Cấu trúc

- `web/` chứa giao diện, danh mục và service worker.
- `worker.mjs` xử lý tìm kiếm, thư viện và khóa theo tài khoản.
- `node build.mjs` tạo Worker tại `dist/server/index.js`. Dùng Node.js 22 trở lên.

## Triển khai

Nhánh chính là `main`. GitHub Actions kiểm tra cú pháp, đóng gói và lưu bản dựng. Máy chủ chạy ứng dụng được quản lý riêng.

Worker cần kho R2 với binding `BUCKET` và secret `MAY_VAULT_KEY` là 32 byte ngẫu nhiên mã hóa Base64. Giữ nguyên secret giữa các lần triển khai để đọc được khóa đã lưu. Không đưa khóa Google, secret, tệp môi trường hoặc dữ liệu người dùng vào Git.

Máy chủ phải đặt sau lớp xác thực đáng tin cậy. Lớp này phải bỏ mọi giá trị `oai-authenticated-user-id` do trình duyệt gửi rồi đặt lại bằng mã người dùng đã xác minh. Không mở trực tiếp Worker ra Internet khi chưa có lớp xác thực này.

Khi đổi tên miền, cập nhật hướng dẫn kết nối trong `web/index.html` và giới hạn tên miền trong Google Cloud. GitHub Pages chỉ phục vụ nội dung tĩnh nên không chạy được các API của Mây.
