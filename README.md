# PTE Study – PTE Academic Practice Platform

Nền tảng luyện thi PTE Academic với chấm điểm AI cho Speaking/Writing, ngân hàng 22 dạng câu hỏi, mock test đầy đủ, và ứng dụng đa nền tảng (Web, Android, iOS).

**Demo:** https://pte-study.up.railway.app

## Kiến trúc

4 service độc lập giao tiếp qua HTTP, đóng gói Docker, deploy trên Railway.

```
Frontend (React)  →  Backend (NestJS)  →  PostgreSQL
                           │
                           ├─→ python-scorer (FastAPI + Whisper)
                           └─→ Gemini API (fallback khi python-scorer lỗi/timeout)
```

## Tech Stack

| Thành phần | Công nghệ |
|---|---|
| Backend | NestJS, TypeORM, PostgreSQL, Passport + JWT, Google OAuth, class-validator, Swagger |
| Frontend | React 18, Vite, TypeScript, TailwindCSS, Zustand, TanStack Query, Capacitor (Android/iOS) |
| AI scoring | python-scorer: FastAPI, OpenAI Whisper (self-host speech-to-text), librosa, Gemini — Backend tự fallback sang Gemini trực tiếp nếu python-scorer gián đoạn |
| Hạ tầng | Docker Compose (dev), Railway (deploy), Codemagic (CI/CD iOS/Android) |

## Tính năng chính

- 22 dạng câu hỏi PTE: 7 Speaking, 2 Writing, 5 Reading, 8 Listening
- Chấm điểm AI cho Speaking/Writing (nội dung, phát âm, độ trôi chảy), chấm trực tiếp bằng code cho các dạng có đáp án cố định
- Mock test đầy đủ, theo dõi tiến độ, lịch sử luyện tập
- Đăng nhập email/password và Google OAuth, phân quyền theo vai trò
- Thanh toán tích hợp
- Đa ngôn ngữ (Việt/Anh), build Web + Android + iOS từ cùng một codebase

## Quick Start

Backend cần python-scorer để chấm Speaking/Writing — nếu không bật, tự fallback sang Gemini (xem [ai-scoring.service.ts](backend/src/ai-scoring/ai-scoring.service.ts)).

```bash
# 1. Database
createdb fly_edu

# 2. Backend — http://localhost:3000 (Swagger: /api/docs)
cd backend && cp .env.example .env   # điền DB credentials + GEMINI_API_KEY
npm install && npm run dev

# 3. Python scorer — http://127.0.0.1:8001
cd python-scorer
python -m venv venv
# activate venv (xem bên dưới), sau đó:
pip install -r requirements.txt
cp .env.example .env                 # điền GEMINI_API_KEY
python run_server.py

# 4. Frontend — http://localhost:5173
cd frontend && npm install && npm run dev
```

**Activate venv:**

```powershell
# Windows (PowerShell)
.\venv\Scripts\Activate.ps1
```
```bash
# macOS / Linux / Git Bash
source venv/bin/activate
```

Không muốn activate thì gọi thẳng `.\venv\Scripts\python.exe run_server.py` (Windows) hoặc `./venv/bin/python run_server.py` (macOS/Linux).

> Gõ `python` báo lỗi mở Microsoft Store trên Windows: do venv chưa được activate (đó là App execution alias giả, không phải Python thật). Activate lại hoặc gọi thẳng đường dẫn `venv\Scripts\python.exe`.

## Cấu trúc thư mục

```
backend/        NestJS REST API
frontend/       React + Vite (Web/Android/iOS qua Capacitor)
python-scorer/  FastAPI microservice chấm điểm AI (Whisper + Gemini)
docs/           Tài liệu nội bộ (design reference, ghi chú bàn giao)
docker-compose.yml
```
