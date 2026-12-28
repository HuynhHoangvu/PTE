# PTE Study – Kangaroo Soft Playful
Đọc 4 ảnh trong references/ trước khi sửa code. 01 là mẫu nhân vật chuẩn: kangaroo cam, tai lớn, má hồng, hoodie xanh lá, túi đựng flashcard. Giữ tỷ lệ và nhận diện khi tạo biến thể Speaking, Writing, Reading, Listening, thi thử, chào hỏi và hoàn thành bài. 02 là bảng tình huống; 03 là định hướng component; 04 là mockup bố cục. Các bảng ảnh là tham chiếu, không dùng nguyên bảng làm asset giao diện. Tạo/tách asset trong suốt riêng nếu cần. Không sao chép mascot Duolingo.

## Triển khai
Kiểm tra cấu trúc repo và tái sử dụng component, giữ nguyên backend, dữ liệu, routes và logic. Dùng Nunito (tiêu đề, nút) và Inter (nội dung), có hỗ trợ tiếng Việt. Nền trắng hoặc xanh rất nhạt, nút xanh đậm, pastel theo kỹ năng, radius 16–24px, spacing 8px, chữ nội dung 16px, CTA 48px trở lên. Không gradient tím xanh, kính mờ, ảnh stock hay trang trí dày đặc. Mascot hỗ trợ, không lấn CTA.
Màn hình desktop 1440×900: điều hướng Luyện tập, Thi thử, Tiến độ, Hồ sơ; hero mascot và CTA Tiếp tục Read Aloud; mục tiêu 79+; tiến độ tuần đã luyện 12 câu; bốn kỹ năng Speaking, Writing, Reading, Listening; lối vào Thi thử. Không hardcode 12/20 hay 60% từ mockup vì chưa có mục tiêu tuần được xác nhận. Dùng dữ liệu thật. Giảm trang trí và sidebar nếu cần để tránh dashboard quản trị. Responsive mobile/tablet, keyboard focus, contrast WCAG AA, reduced motion. Kiểm tra lại luồng học và build/test.
Bộ kit cũ ở legacy/ chỉ là tham khảo phụ; hướng kangaroo và tokens mới ưu tiên nếu xung đột.


## Bàn giao bản đã triển khai ngày 2026-12-11

Mã nguồn đã được đẩy lên main ở commit [88cb2cf](https://github.com/PacificPep26/PTE/commit/88cb2cf). File này lưu hướng dẫn UI. Nhật ký chi tiết nằm trong [HANDOFF_UI_QA.md](../HANDOFF_UI_QA.md).

### Tiếp tục phát triển giao diện

- Dùng bảng màu trong design-tokens.json và component đang có. Các màu dùng trong build frontend nằm trong frontend/tailwind.config.js, còn component style chung và animation nằm trong frontend/src/index.css.
- Dùng ảnh độc lập trong frontend/public/kangaroo. welcome.webp dùng khi chào hỏi, celebrate.webp dùng khi đạt mục tiêu. Các ảnh trong references/ là tài liệu tham chiếu.
- Dashboard lấy dữ liệu thật từ API và mục tiêu đã lưu. Chỉ hiển thị tổng lượt luyện đã ghi nhận cho tới khi API có dữ liệu theo tuần.
- Icon của 22 dạng bài nằm trong frontend/src/pages/SkillPage.tsx. Danh sách câu hỏi dùng MQuestionListPage.tsx trên cả desktop và mobile. Backend trả position theo toàn bộ dạng bài trước khi lọc hoặc phân trang. Giữ mã gốc và ID để liên kết với câu hỏi, lịch sử và bookmark.

### Luồng cần giữ khi sửa

- Đăng ký email thành công chuyển về Đăng nhập trên desktop và mobile. Email đi qua state của route; mật khẩu được để trống và chưa lưu JWT. Đăng nhập Google trên web mobile dùng cùng thành phần với desktop, tự co theo chiều rộng và theo lựa chọn VI/EN.
- Mock gửi kèm toàn bộ đáp án hiện tại khi nộp. Server dùng cùng snapshot để lưu đáp án và chấm, không cho autosave đến muộn hoặc nộp lại ghi đè kết quả đã hoàn tất. Khi Speaking còn chấm, server lưu đủ đáp án và trả 409 để có thể nộp lại.
- Ưu tiên hiệu ứng ngắn, nhẹ, hỗ trợ prefers-reduced-motion. Mascot có hiệu ứng đung đưa lúc chào và nhảy nhẹ khi ăn mừng.

### Chạy và đối chiếu local

1. Từ root chạy docker compose up -d postgres python-scorer. Compose đưa Postgres ra cổng 5433 và scorer ra cổng 8001.
2. Từ backend chạy npm.cmd run start:dev. Khi cần, đặt DB_PORT=5433 và PYTHON_SCORER_URL=http://127.0.0.1:8001 cho tiến trình local. Kiểm tra cổng thực tế trước khi mở frontend.
3. Từ frontend chạy npm.cmd run dev -- --port 5176. Mở http://localhost:5176/login. Kiểm tra TypeScript ở cả hai thư mục và chạy build frontend trước khi push.
4. Để thử Google OAuth thật, backend cần GOOGLE_CLIENT_ID khớp với VITE_GOOGLE_CLIENT_ID và origin đang dùng phải được cho phép trong Google Cloud. Luồng OAuth thật chưa được xác minh trên localhost.

### Kết quả đã xác minh

- Frontend và backend TypeScript, build production frontend, git diff --check đạt trước khi push.
- QA qua API local với đề một câu cho mỗi kỹ năng lưu đủ 4/4 đáp án và đạt 85/90. Điểm thành phần Speaking 90, Writing 68, Reading 90, Listening 90. Đã kiểm tra nộp lại và autosave đến muộn. Chưa xác minh lại thao tác bấm Nộp bài qua trình duyệt sau bản sửa.
- Đăng ký và đăng nhập qua API local thành công. Danh sách Read Aloud giữ đúng số thứ tự qua tìm kiếm, lọc độ khó và phân trang. Tên QA nội bộ được thay bằng phần nội dung phù hợp khi hiển thị.
