# Đặc tả UI — Soft Playful

## 1. Tính cách
Friendly, fresh, focused. Người học PTE trưởng thành cần giao diện dễ quay lại mỗi ngày, không cảm giác bị chấm điểm liên tục. Dùng góc bo mềm, nét minh họa đơn giản, màu pastel làm phân vùng, tiêu đề đậm. Một màu chính cho hành động, không phải bốn nút chính đồng thời.

## 2. Layout desktop
- Viewport tham chiếu 1440×900, header cao 80px, max-width nội dung 1200px, lề 120px.
- Header: wordmark PTE Study bên trái; menu ngang Luyện tập / Thi thử / Tiến độ / Hồ sơ bên phải. Tab đang chọn mint, text forest. Không thêm thông báo nếu chưa có chức năng.
- Tiêu đề: Luyện tập hôm nay, 36px/46px, weight 750; subtitle 16px: “Mỗi ngày một chút, tiến gần hơn đến mục tiêu.”
- Grid 760px + 416px, gap 24px. Cột trái hero 300px; nền mint, padding 32px, chữ “Bài tập tiếp theo”, Read Aloud, mô tả một dòng, CTA “Tiếp tục Read Aloud”. Minh họa bên phải hero 210px, không che chữ. Nút cao 52px, radius 14px, xanh forest; không có CTA ngang cấp.
- Cột phải: một panel trắng, border nhẹ, mục tiêu 79+ và “Tuần này đã luyện 12 câu”. Số lớn, không bar phần trăm nếu thiếu tổng. Dưới là panel Thi thử màu vàng nhạt, liên kết có mũi tên; không dùng nút xanh chủ đạo.
- Khu kỹ năng dưới hero: heading “Luyện theo kỹ năng”, 2×2 module ngang, icon minh họa bên trái, label và mô tả giữa, mũi tên phải. Mỗi module nền pastel nhẹ theo kỹ năng, không số thống kê. Speaking, Writing, Reading, Listening. Các module là vùng click nếu điều hướng toàn khối; không lồng button trong link.
- Khoảng cách: hệ 4/8px; gap 16/24/32, radius 16–24px. Không dùng ảnh phong cảnh hay trang trí làm mất không gian học tập.

## 3. Màu sắc & chữ
Dùng tokens.json. Màu chính #217A45 cho CTA nền tối chữ trắng; #58CC72 chỉ dùng cho accent minh họa/nhận diện, không dùng làm nền chữ trắng nhỏ. Nền #F7FAF8. Chữ #192D25 và #53655C. Be Vietnam Pro hoặc font sans hỗ trợ tiếng Việt của dự án; fallback Inter, system-ui, sans-serif. H1 36/46, H2 24/32, card title 20/28, body 16/24, caption 14/20. Không dùng quá 3 weight chính (400/600/750).

## 4. Nội dung
Read Aloud: “Luyện phát âm và độ trôi chảy khi đọc thành tiếng.” Speaking: “Phát âm và phản xạ nói”; Writing: “Diễn đạt rõ ràng, mạch lạc”; Reading: “Đọc hiểu và xử lý thông tin”; Listening: “Nghe hiểu và ghi nhớ ý chính”. Thi thử: “Làm quen cấu trúc và thời gian thi.” Dữ liệu 79+ và 12 câu là nội dung tham chiếu theo brief; bản thật lấy từ dữ liệu người học nếu có. Không tự thêm số câu hôm nay, thời lượng hay phần trăm.

## 5. Responsive
1024–1199px: container padding 24px; grid 2 cột linh hoạt, hero minh họa thu nhỏ; nếu thiếu chỗ thì xếp cột phải dưới hero. Dưới 768px: một cột, padding 20px; hero CTA rộng 100%, minh họa nhỏ hoặc ẩn nếu chật; thứ tự hero → kỹ năng → tiến độ → thi thử. Kỹ năng một cột dưới 480px. Điều hướng mobile dạng thanh dưới 4 mục nếu tương thích layout hiện có, chừa safe-area và padding đáy; không để che nội dung.

## 6. Trạng thái và accessibility
Hover CTA #196438; active #14522E; focus ring 3px #217A45 với offset 3px; disabled dùng nền xám và chữ rõ, không chỉ đổi màu để báo lỗi. Hit area tối thiểu 44×44px. Text thường tương phản WCAG AA 4.5:1; chữ lớn 3:1; kiểm tra lại trên nền thực. Điều hướng keyboard, focus-visible, aria-current, heading semantic. SVG trang trí alt rỗng, không dùng làm nhãn duy nhất. Loading skeleton giữ kích thước; trạng thái lỗi có thông báo tiếng Việt và thử lại. Không animation liên tục; hỗ trợ prefers-reduced-motion.

## 7. Tiêu chí nghiệm thu
- Người mới nhận ra CTA chính trong vài giây; header và 4 kỹ năng dễ tìm.
- Desktop 1440×900 hiển thị các chức năng chính, không tràn ngang, không cắt dấu tiếng Việt.
- Màu phân kỹ năng nhất quán; nút chính duy nhất nổi trội; minh họa đồng bộ.
- Các link và nút đi tới chức năng hiện hữu, không phá dữ liệu/auth/scoring.
- Mobile dùng được bằng một tay, không có nội dung bị thanh nav che.
