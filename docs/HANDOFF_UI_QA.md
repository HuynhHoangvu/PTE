# Handoff: dọn icon "AI sến" + kiểm tra full chức năng — PTE Study

## Context
Đang luyện tập + dọn dẹp project PTE Study (D:\victor\PTE) cùng Claude. Phiên làm việc sắp hết token / có thể bị ngắt giữa chừng. File này ghi lại đúng trạng thái hiện tại để agent khác (Claude session mới, hoặc Codex) đọc vào là làm tiếp được ngay, không cần hỏi lại từ đầu.

Repo: NestJS backend (`backend/`) + React/Vite frontend (`frontend/`) + Python FastAPI scorer (`python-scorer/`) + Postgres, chạy qua Docker Compose, deploy Railway. README.md đã có phần "Kiến trúc & Công nghệ" mô tả đầy đủ stack.

## Đã làm xong trong phiên này (không cần làm lại)
1. **Fix bug chấm điểm bị lặp text vô hạn** — root cause: Gemini đôi khi sinh JSON degenerate (lặp vô hạn 1 field). Đã thêm `sanitizeWordErrors()` trong `backend/src/ai-scoring/ai-scoring.service.ts` (cắt độ dài + lọc entry giống bị lặp), và phòng thủ `truncate` ở `frontend/src/components/practice/shared/AITutorPanel.tsx`.
2. **Dọn icon `Sparkles` (lucide-react)** — coi là "icon AI sến/sáo rỗng" theo yêu cầu người dùng. Đã xóa khỏi: `SkillPage.tsx`, `DashboardPage.tsx` (greeting — xóa hẳn, không thay icon khác), `AITutorPanel.tsx` (vocab panel header → đổi thành `ArrowUpRight`), `AdminPage.tsx` (sidebar nav "Chấm điểm & AI" → đổi thành `Bot`).
3. Giữ nguyên icon `Bot` ở 2 chỗ hợp lý về ngữ nghĩa (không phải icon sáo rỗng): `AITutorPanel.tsx` box "AI Tutor" và `MOnboardingGate.tsx` slide "AI chấm điểm tức thì" — **không cần đổi 2 chỗ này**, đã cân nhắc và quyết định giữ.
4. Chạy `npx tsc --noEmit` cả `frontend/` và `backend/` sau khi sửa — sạch, không lỗi type.
5. README.md đã có mục "Kiến trúc & Công nghệ" (để ghi CV) — không cần viết lại.

## Việc còn lại — 2 việc độc lập, có thể chia cho 2 agent khác nhau

### Việc A — Audit & dọn icon, màu sắc, style "kiểu AI generic" trong toàn bộ frontend
Mục tiêu: không chỉ icon — rà soát **3 thứ**, giảm cảm giác "giao diện AI generic mặc định" (gradient tím-xanh, icon lấp lánh, bo tròn/shadow rập khuôn):

**A1. Icon đáng ngờ còn sót (ngoài `Sparkles` đã xử lý)**
- Grep toàn bộ `frontend/src` tìm: `Wand`, `Magic`, `Zap`, `Rocket`, `BrainCog`.
- Với mỗi chỗ tìm được: đọc context quanh dòng, xem icon có ngữ nghĩa thật (ví dụ `Bot` cho nhãn "AI Tutor" — giữ nguyên, đã quyết định ở phiên trước) hay chỉ trang trí sáo rỗng (ví dụ `Sparkles` đã xóa) — quyết định theo từng chỗ, **không xóa hàng loạt không kiểm tra**.

**A2. Màu sắc & cách phối màu**
- Đọc `frontend/tailwind.config.js` xem bảng màu custom đang khai báo gì (tìm biến kiểu `brand-gold`, `LUX.*` — đã thấy dùng trong `DashboardPage.tsx`).
- Grep các class `bg-gradient-to-`, `from-purple-`, `to-blue-`, `from-indigo-` lặp lại nhiều file — đây là dấu hiệu điển hình của "màu AI-generated mặc định". So sánh với bảng màu custom đã có, xem có bị trộn lẫn 2 hệ màu không.
- Mục tiêu: 1 bảng màu nhất quán, không phải gradient tím-xanh-neon mặc định của AI tool.

**A3. Style tổng thể (bo góc, shadow, spacing, typography)**
- So sánh giữa các trang chính xem có đang dùng chung 1 "ngôn ngữ thiết kế" không: bo góc (`rounded-xl` vs `rounded-2xl` vs `rounded-full` trộn lẫn không lý do), shadow (`shadow-sm` vs box-shadow tùy tiện), khoảng cách (padding/margin có theo 1 scale nhất quán không), font (có đang dùng đúng font đã khai trong Tailwind config không, hay lẫn font mặc định trình duyệt).
- Ưu tiên các trang chính trước: `DashboardPage.tsx`, `AdminPage.tsx`, `SkillPage.tsx`, `AITutorPanel.tsx`, các file trong `frontend/src/mobile/pages/`.

**Cách làm chung:**
1. Nếu agent đó có sẵn skill thiết kế UI (ví dụ `frontend-design`), load skill đó **trước khi sửa hàng loạt** để định hướng bảng màu/style nhất quán, tránh tạo ra 1 kiểu mặc định AI khác thay cho kiểu cũ.
2. Sau mỗi batch sửa, chạy `cd frontend && npx tsc --noEmit` để bắt lỗi import/JSX treo (bài học từ bug `Sparkles` undefined gặp phải phiên trước — xóa import mà quên xóa JSX dùng nó).
3. Việc đổi màu/style quy mô lớn nên có 1 bản "trước/sau" (screenshot hoặc mô tả) để người dùng duyệt trước khi áp dụng hết toàn bộ, vì đây là thay đổi diện rộng, khó revert gọn nếu sai hướng.

### Việc B — Kiểm tra full chức năng (manual QA + chạy app thật)
Mục tiêu: JD/kế hoạch học đã nói rõ repo **chưa có test tự động nào** — đây là QA thủ công tạm thời, không thay thế việc viết test.

Cách chạy app (đã verify chạy được trong phiên này):
```bash
# Postgres + python-scorer qua Docker (đã có docker-compose.yml ở root)
cd D:\victor\PTE && docker compose up -d postgres python-scorer

# Backend (http://localhost:3000, Swagger: /api/docs)
cd backend && npm install && npm run start:dev

# Frontend (http://localhost:5173)
cd frontend && npm install && npm run dev
```
Lưu ý: cổng Postgres mapping là `5433:5432` trong `docker-compose.yml` — nếu máy khác đang chiếm 5433 (từng gặp do 1 project Docker khác trên máy), đổi sang cổng khác và cập nhật `backend/.env` cho khớp (`DB_PORT`), **đừng commit** thay đổi cổng này vào `docker-compose.yml` nếu chỉ là workaround riêng cho máy.

Checklist luồng cần test tay (ghi lại kết quả PASS/FAIL cụ thể, không chỉ "ok"):
- [ ] Đăng ký tài khoản mới, đăng nhập (JWT), đăng nhập Google OAuth
- [ ] Làm 1 câu Speaking (Read Aloud) — ghi âm, nộp bài, nhận điểm — kiểm tra `word_errors` không còn bị lặp text (fix ở mục đã làm xong #1)
- [ ] Làm 1 câu Writing (Essay hoặc SWT) — nộp text, nhận điểm
- [ ] Làm 1 câu loại xác định (MCQ/FIB) — xác nhận chấm đúng/sai chính xác, không qua AI
- [ ] Mock test đầy đủ — bắt đầu, làm hết, nộp, xem kết quả tổng
- [ ] Trang Admin: xem danh sách câu hỏi, sửa câu hỏi, xem tab "Chấm điểm & AI"
- [ ] Payment flow (module `backend/src/payments/`) — tạo payment, xem trạng thái
- [ ] Dictionary lookup (`GET /dictionary/:word`)
- [ ] Kiểm tra UI mobile (Capacitor build hoặc responsive browser) cho ít nhất màn Onboarding + 1 màn practice
- [ ] Test lại đúng bug vừa fix: làm 2-3 lần Read Aloud liên tiếp, xác nhận không còn thấy text lặp dạng "caps sound missing ending s sound caps..."

Ghi kết quả thẳng vào cuối file này (mục "## Kết quả QA" bên dưới) khi test xong từng mục, để agent sau biết đã test tới đâu.

## Kết quả QA
*(agent chạy test tự điền vào đây, định dạng: ngày — mục test — PASS/FAIL — ghi chú)*

## Ghi chú cho agent nhận việc tiếp
- Không tự ý "dọn" `client_secret_*.json`, các file `.sql`/`.dump`/`media_backup/` ở root — đã xác nhận chúng **chưa từng vào git** (gitignore cover đủ), không phải việc cần làm.
- Không sửa `backend/Dockerfile` hay cấu trúc multi-stage build — đã xác nhận đúng cho production/Railway, chỉ có docker-compose dev override `npm run start:dev` là điểm cần biết (không chạy `nest` CLI trong container production, nên chạy backend/frontend bằng npm trực tiếp ngoài Docker khi dev local, chỉ Postgres + python-scorer chạy qua Docker).
- `backend/railway.json` và `backend/nixpacks.toml` đã bị xóa (từng xung đột builder với `railway.toml`) — không cần tạo lại.


### Việc A — Audit và bản trước/sau để duyệt

- A1: Dashboard dùng tia sét cho số câu đã luyện. Đổi sang ClipboardList để biểu thị danh sách câu hỏi. Không còn icon Wand, Magic, Zap, Rocket, BrainCog hoặc Sparkles trong frontend/src. Các kết quả “Magic” là tên trong chú thích. Bot ở AI Tutor, Onboarding và menu Admin có ngữ nghĩa trực tiếp.
- A2: Màn Luyện tập mobile trước đây dùng bốn nền chuyển sắc và bốn màu icon riêng. Sau sửa, các thẻ dùng nền trắng, icon vàng nhạt và chữ nâu đậm theo token brand. Banner dùng nền than phẳng. Các gradient Tailwind còn lại chủ yếu dùng vàng hoặc xám. SkillPage còn icon Listening màu tím phẳng; Onboarding còn nền xanh đậm và xanh lá. Đây là các vị trí cần xem cùng bản mẫu nếu duyệt mở rộng bảng màu.
- A3: Bản mẫu dùng thẻ card có rounded-2xl và shadow-card, icon rounded-xl, padding 16 px. Body hiện dùng Nunito và tiêu đề chính dùng Sora qua font-display. Dashboard và AI Tutor còn thẻ rounded-3xl và shadow khác nhau, Admin có các khối bề mặt gọn hơn, một số màn mobile có shadow lớn cho hộp thoại. Đề xuất dùng card chuẩn cho thẻ nội dung, duy trì phân cấp riêng cho banner và hộp thoại. Chờ duyệt mẫu trước khi đổi các trang diện rộng.
- Frontend tsc --noEmit và git diff --check đều đạt.

### Việc B — Kết quả ngày 2026-12-11

- 2026-12-11 — Đăng ký và JWT — PASS — Tạo tài khoản QA, đăng nhập rồi gọi GET /api/auth/me xác nhận đúng email.
- 2026-12-11 — Google OAuth — FAIL — POST /api/auth/google trả 401 vì backend thiếu GOOGLE_CLIENT_ID. Chưa thử đăng nhập bằng tài khoản Google.
- 2026-12-11 — Speaking Read Aloud — FAIL — Nộp audio WAV giọng mẫu qua API thành công. Gemini từ chối quyền 403 khi chuyển âm thanh thành văn bản. Kết quả SCORED 0, phản hồi rỗng. Chưa xác minh thu bằng mic trên giao diện.
- 2026-12-11 — Writing SWT — FAIL — Bài tóm tắt một câu đã được lưu, nhưng trả SCORED 0, mọi tiêu chí bằng 0 và phản hồi rỗng sau lỗi Gemini 403.
- 2026-12-11 — Reading MCQ — PASS — Cùng câu mẫu, đáp án A đúng được 90, B sai được 0. Cả hai trả điểm trực tiếp qua nhánh chấm xác định.
- 2026-12-11 — Mock test — PASS (đề mẫu hai câu) — Bắt đầu, lưu cả hai câu trả lời Writing và Reading, nộp, xác nhận COMPLETED và mở trang kết quả Chrome. Tổng 40/90, Writing 68, Reading 90. Chưa xác minh đề đủ bốn kỹ năng.
- 2026-12-11 — Admin — PASS — Dùng tài khoản admin local, xem danh sách và lưu sửa tiêu đề câu mẫu qua API, đọc lại để đối chiếu. Mở được tab Chấm điểm & AI trong Chrome.
- 2026-12-11 — Payment — PASS — Tạo yêu cầu gói 20 ngày và xem lại trên GET /api/payments/my ở trạng thái pending, 249.000 VND.
- 2026-12-11 — Dictionary — PASS — GET /api/dictionary/hello trả phiên âm và các mục định nghĩa.
- 2026-12-11 — Mobile — PASS (Chrome 390 px) — Onboarding qua các slide, phần cá nhân hóa và hai ô đồng ý với Android mô phỏng, ghi nhận hoàn tất. Màn Luyện tập có đủ bốn thẻ, không tràn ngang và mở được Speaking. Chưa kiểm tra trên thiết bị native.
- 2026-12-11 — Read Aloud lặp 3 lần — CHƯA XÁC MINH E2E — Ba lần nộp trả wordErrors rỗng và điểm 0 khi Gemini lỗi 403. Kiểm tra trực tiếp sanitizeWordErrors đạt với chuỗi lặp mẫu, giữ mục bình thường và cắt issue/tip theo giới hạn 120/300 ký tự.

Backend chạy với DB_PORT=5433 chỉ ở tiến trình QA để khớp Compose. Docker Postgres hoạt động. Trong lượt kiểm tra ghi trên, Python scorer đang build lần đầu và backend chưa kết nối tới nó. Dữ liệu tài khoản, payment, câu hỏi và đề mock mẫu nằm trong Postgres local.


### 2026-12-11 — Triển khai mẫu UI đã duyệt và QA lại

- 2026-12-11 — Việc A, áp dụng mẫu — PASS — Dashboard desktop dùng banner than phẳng và card trắng chuẩn. Skill, Admin và AI Tutor dùng thẻ cùng bo góc/bóng đổ. Mobile áp dụng các bề mặt này ở Dashboard, Analytics, Mock Test, danh sách câu, Profile và các trang điều khoản. Ba slide Onboarding đồng bộ nền than và điểm nhấn vàng. Huy hiệu kỹ năng dùng vàng nhạt ở các màn luyện tập. Màu phân biệt chuỗi dữ liệu và trạng thái được giữ ở nơi chúng mang thông tin.
- 2026-12-11 — Việc A, kiểm tra trình duyệt — PASS — Chrome 390 px đi hết Onboarding với Android mô phỏng, mở Dashboard, Luyện tập, Listening, Analytics và Mock Test. Chrome 1440 px mở Dashboard, Speaking và tab Chấm điểm & AI trong Admin. Các trang kiểm tra không tràn ngang. Frontend tsc --noEmit và git diff --check đạt.
- 2026-12-11 — Railway CLI — FAIL (scorer production) — Dự án PTE chỉ có môi trường production. Service python-scorer báo FAILED ở deployment 01b2ab2e-a48a-45e0-a5f7-3d89527a6825. Hai deployment sau đó có trạng thái REMOVED. Log build của lần FAILED cho thấy Railpack phân tích root monorepo và không nhận dạng được ứng dụng; file python-scorer/railway.toml của repo chỉ định Dockerfile trong thư mục scorer. Chỉ đọc trạng thái/log Railway.
- 2026-12-11 — Python scorer local — PASS — Docker Compose build và khởi động thành công, GET :8001/health HTTP 200. Nest QA chạy :3001 với DB_PORT=5433 và PYTHON_SCORER_URL=http://127.0.0.1:8001 chỉ cho tiến trình QA. Log scorer xác nhận POST /score HTTP 200 và Whisper tiny chạy trên CPU.
- 2026-12-11 — SWT qua Python — PASS — 7/7, content 2/2, form 1/1, grammar 2/2, vocabulary 2/2. Phản hồi hiện đủ 3/3 ý chính và xác nhận bài gồm một câu.
- 2026-12-11 — Read Aloud qua Python — PASS — Ba lượt WebM giọng tổng hợp có bản chép lời, lần lượt 15/15, 14/15, 14/15. Hai lượt sau bỏ âm s trong books hoặc bỏ từ learning, content giảm từ 5 xuống 4. Lần chạy đầu gặp 429 khi thăm dò điểm; chạy lại với khoảng chờ 4 giây hoàn tất.
- 2026-12-11 — Điều kiện tái hiện wordErrors — CHƯA XÁC MINH NHÁNH GEMINI — Ba lượt Read Aloud qua Python đều nhận wordErrors rỗng. Phản hồi ScoreResult của Python không có trường này. Lượt trước đã xác nhận bộ lọc backend bằng chuỗi lặp mẫu, còn lỗi xuất hiện từ phản hồi Gemini thực tế chưa được tái kiểm tra.
- 2026-12-11 — Mock đủ bốn kỹ năng qua API — PASS — Đề mẫu một câu mỗi kỹ năng, bắt đầu, lưu đủ bốn câu, nộp, trạng thái COMPLETED. Attempt 12c86596-15db-4a2d-b147-0e0731f09fee hiện tổng 66/90, Speaking 15, Writing 68, Reading 90, Listening 90. Backend hiện dùng trực tiếp điểm Speaking 15/15 khi tính trung bình với các phần còn lại theo thang 90.

- 2026-12-11 — Mock đủ bốn kỹ năng qua giao diện Chrome — FAIL — Bắt đầu đề, thu Speaking bằng mic mô phỏng, nhập Writing, chọn Reading, phát audio Listening và chọn đáp án. Trước khi nộp, giao diện hiện 1/1 ở cả bốn kỹ năng. Sau khi xác nhận Nộp bài, API lưu COMPLETED với answers rỗng và điểm tổng 0/90. MockTestExamPage gọi submitAttempt trực tiếp từ nút xác nhận và không lưu answers hiện tại trước khi nộp. Timer autosave 30 giây cũng được tạo lại sau mỗi thay đổi timeLeft, trong khi đồng hồ cập nhật mỗi giây. Đề mẫu đã lưu tường minh qua API vẫn mở đúng 66/90 và đủ bốn điểm kỹ năng trong Chrome.


### 2026-12-11 — Thiết kế lại toàn bộ frontend

- Áp dụng giao diện sổ tay luyện thi trên desktop và mobile. Nền giấy, chữ than, vàng đất cho thao tác chính, font Inter, danh sách có đường kẻ và mặt phẳng ít bóng. Sidebar, tab mobile, nút, form, hộp thoại và thẻ dùng chung hệ giao diện.
- Đăng nhập/đăng ký dùng form một cột. Onboarding native mô phỏng dùng một màn chào trước khi đặt mục tiêu và đồng ý điều khoản. Dashboard đặt thao tác luyện lên đầu. Desktop/mobile dùng chung danh sách kỹ năng, dạng bài và danh sách câu hỏi có tìm kiếm, độ khó.
- Màn luyện tập, mock test, hồ sơ, lịch sử, bookmarks, analytics, điều khoản, quyền riêng tư và Admin dùng bố cục, kiểu chữ và thành phần đồng bộ. Kết quả mock và AI Tutor hiện điểm bằng chữ số, kèm các hàng tiêu chí.
- QA UI — PASS — Chrome 1440 px và 390 px mở các màn chính, chuyển tới danh sách Read Aloud, chọn bộ lọc độ khó, mở tab Chấm điểm & AI, đi qua onboarding Android mô phỏng và xem kết quả mock 40/90 từ bản ghi đã có. tsc --noEmit, Vite production build và git diff --check đạt.
- Lỗi lưu đáp án mock khi xác nhận nộp từ Chrome ở lượt QA trước vẫn là mục cần xử lý riêng. Lượt này xác minh giao diện kết quả bằng bài đã lưu.


### 2026-12-11 — Kangaroo Soft Playful

- Áp dụng brief docs/design/READ-ME-CODEX.md và bảng màu docs/design/design-tokens.json cho frontend desktop/mobile. Nunito cho tiêu đề và thao tác chính, Inter cho nội dung, nút xanh đậm, nền trắng/mint, card pastel theo kỹ năng.
- Minh họa Kangaroo đã tách thành asset trong suốt dùng riêng cho trang học, đăng nhập/onboarding và khi đạt mục tiêu ở kết quả. Bộ minh họa nhỏ theo kỹ năng được dùng trong thư viện luyện tập.
- Dashboard đọc mục tiêu đã lưu, lượt luyện từ API và dạng bài gần nhất. Khi chưa có mục tiêu, hiện “Chưa đặt”. Tổng lượt luyện được ghi rõ là tổng ghi nhận vì API hiện tại không trả tổng chính xác theo tuần.
- Các màn ngân hàng câu hỏi, làm bài, thi thử, AI Tutor, kết quả, tiến độ, hồ sơ và Admin dùng chung màu, font và thành phần mới. Không thay đổi backend, schema hoặc dữ liệu.
- tsc --noEmit, Vite build và git diff --check đạt. Bộ asset có trong build. QA trình duyệt chưa thực hiện được vì quyền mở localhost:5176 không được cấp. Lỗi mất đáp án khi nộp mock từ giao diện ở lượt QA trước vẫn cần xử lý riêng.


### 2026-12-11 — Nộp mock, Google trên web mobile và chuyển động

- Form thi gửi ảnh chụp trạng thái đáp án cùng POST submit. Backend lưu đáp án và điểm trên cùng lần cập nhật; autosave chạy mỗi 30 giây và không đè bài đã hoàn tất. Khi Speaking còn chấm, backend giữ đủ đáp án và trả 409 để nộp lại. Speaking có rubric được chuẩn hóa sang thang 90.
- QA API local với Postgres và Python scorer — PASS — Đề mẫu 4 câu, một câu mỗi kỹ năng. Khi Speaking còn chấm đã kiểm tra đủ 4 đáp án được lưu, trạng thái IN_PROGRESS. Khi hoàn tất, lưu đủ 4 đáp án với tổng 85/90 (Speaking 90, Writing 68, Reading 90, Listening 90), không đổi khi autosave đến muộn hoặc nộp lại. Attempt 97987be1-85eb-46ff-90cd-ececb4cc3428. TypeScript và build đạt. Trình duyệt đã lưu thiết lập từ chối đọc localhost:5176, nên chưa chạy xác minh bằng thao tác bấm trên UI.
- Form đăng nhập và đăng ký web ở viewport nhỏ đã dùng GoogleSignIn. Nút co theo độ rộng và lấy locale từ lựa chọn VI/EN. Đã sửa cả thông báo xác thực và tiêu đề tab bị lẫn ngôn ngữ. OAuth thật chưa được xác minh; backend local chưa có GOOGLE_CLIENT_ID.
- Thêm hiệu ứng vào màn học, thẻ, nút và mascot chào/ăn mừng. Hỗ trợ prefers-reduced-motion.


### 2026-12-11 — Đăng ký, ngân hàng câu hỏi và commit

- Đăng ký bằng email đưa về Đăng nhập, điền đúng email vừa đăng ký, để trống mật khẩu. Đăng ký và đăng nhập qua API local đã đạt.
- Bổ sung icon cho 22 dạng bài ở cả bốn kỹ năng. Danh sách hiển thị tên dễ đọc theo nội dung, số câu cố định qua bộ lọc và trạng thái “Chưa luyện” cho câu chưa chấm. QA với 5 câu Read Aloud qua API đã đạt.
- Frontend Kangaroo và các sửa đổi backend về nộp mock, vị trí câu đã push lên origin/main ở 88cb2cf. TypeScript hai phía và build frontend đạt. Xem hướng dẫn tiếp nối tại [docs/design/READ-ME-CODEX.md](docs/design/READ-ME-CODEX.md).
