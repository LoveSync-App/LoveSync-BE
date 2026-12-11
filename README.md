# LoveSync Backend (V2.0)

[![LoveSync-BE CI/CD](https://github.com/LoveSync-App/LoveSync-BE/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/LoveSync-App/LoveSync-BE/actions/workflows/ci-cd.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-ec3b76.svg)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.12-339933.svg)](https://nodejs.org/)
[![NestJS](https://img.shields.io/badge/NestJS-11-E0234E.svg)](https://nestjs.com/)

Backend API, Realtime Socket.IO & AI Matchmaking service cho **LoveSync V2** — ứng dụng kết nối từ giai đoạn **Tìm bạn hợp gu cùng AI (Single Discovery)** đến không gian riêng tư **Cặp đôi chính thức (Couple Space)**.

---

## Tính năng chính

- **Xác thực & Chống spam (`AuthModule`):**
  - Đăng ký tài khoản 2 bước với **xác thực Email OTP** (Redis SHA-256, cooldown 60s, giới hạn 5 lần thử) tránh spam mail ảo.
  - Đăng nhập Email/Mật khẩu, Google/Firebase, JWT + Refresh Token rotation, quản lý phiên đăng nhập đơn thiết bị và khôi phục mật khẩu bằng OTP.
- **AI Discovery & Matchmaking (`DiscoveryModule` — V2):**
  - Hồ sơ tìm bạn với bộ lọc Giới tính, Độ tuổi, khoảng cách GPS (`2dsphere` index, fallback theo Tỉnh/Thành) và 6 câu hỏi Quiz tính cách.
  - **AI Matchmaker 3 lớp chuẩn OpenAI SDK** (`AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` — tương thích OpenAI, Gemini OpenAI-compat, Groq, OpenRouter, Ollama) kèm Redis cache 24h và **rule-based fallback**:
    1. Sinh **AI Vibe Persona** từ Quiz & sở thích.
    2. Chấm `% Hợp gu` & giải thích lý do kết nối ngắn gọn.
    3. Sinh **3 câu mở lời (AI Icebreakers)** cá nhân hóa khi Match.
  - **Match Chat Realtime** (`/discovery` Socket.IO namespace), danh sách **"Ai đã thích bạn"**, và luồng **"Chính thức ghép đôi"** chạy **MongoDB Transaction** nâng cấp Match thành Couple Space (tự ẩn hồ sơ Discovery & archive các Match còn lại).
- **Không gian Cặp đôi (`Couple Space`):**
  - Ghép đôi qua mã QR/mã mời, đếm ngày yêu, lịch sự kiện & nhắc hẹn tự động.
  - **Chat Realtime E2EE** (`/chat` Socket.IO, mã hóa đầu cuối RSA-2048 + AES-256-GCM), gửi ảnh/file và chia sẻ vị trí trực tiếp.
  - **Gọi thoại & Video Call (`LiveKit`)** kèm **data-only high-priority FCM** hỗ trợ đổ chuông native CallKit khi tắt màn hình và giải mã tin nhắn E2EE cục bộ trên thiết bị.
  - **Album & Kỉ niệm** lưu trữ đối tượng qua **MinIO (S3-compatible)** có kiểm duyệt MIME & kích thước.
- **Idempotent Mock Data Seeding (`MockDataModule`):**
  - Tự động nạp 13 tài khoản mẫu (1 tài khoản demo + 12 hồ sơ đơn thân + 3 lượt Like + 1 Match Chat mẫu) khi `ENABLE_MOCK_DATA=true` ở môi trường dev; tự bỏ qua bản ghi đã tồn tại và tự chặn khi `NODE_ENV=production`.

---

## Kiến trúc & Luồng hoạt động

### 1. Kiến trúc tổng quan

```mermaid
flowchart LR
    App["LoveSync Mobile (Flutter)"] -->|"REST API & Socket.IO"| BE["LoveSync Backend (NestJS :8080)"]

    BE --> Mongo[("MongoDB 7 (Database)")]
    BE --> Redis[("Redis 7 (Cache & OTP)")]
    BE --> MinIO[("MinIO S3 (Media)")]
    BE --> AI["OpenAI-Compatible AI"]
    BE --> LiveKit["LiveKit Cloud (WebRTC)"]
    BE --> FCM["Firebase FCM & SMTP"]
```

### 2. Hành trình người dùng (Từ làm quen đến cặp đôi)

```mermaid
flowchart LR
    Reg["Đăng ký & Xác thực Email"] --> Quiz["Tạo hồ sơ & Trắc nghiệm tính cách"]
    Quiz --> Swipe["Lướt thẻ & Xem độ hợp gu từ AI"]
    Swipe --> Match["Trò chuyện cùng gợi ý mở lời AI"]
    Match -->|"Đồng ý hẹn hò"| Couple["Không gian Cặp đôi (Nhắn tin, Gọi video, Album, Bản đồ)"]
```

### 3. Cơ chế Nhắn tin bảo mật & Gọi điện khi tắt màn hình

```mermaid
sequenceDiagram
    participant A as Người gửi
    participant BE as Máy chủ LoveSync
    participant FCM as Dịch vụ thông báo
    participant B as Người nhận

    Note over A,B: Nhắn tin riêng tư (Mã hóa đầu cuối)
    A->>BE: Gửi tin nhắn đã được khóa bảo mật
    BE->>FCM: Gửi tín hiệu đánh thức khi người nhận tắt app
    FCM->>B: Mở khóa tin nhắn ngay trên máy & hiện thông báo

    Note over A,B: Gọi thoại & Video (Đổ chuông khi khóa máy)
    A->>BE: Bắt đầu cuộc gọi & tạo phòng gọi
    BE->>FCM: Gửi tín hiệu cuộc gọi đến
    FCM->>B: Hiện màn hình đổ chuông như cuộc gọi thường
    B-->>A: Bấm nghe & kết nối trực tiếp hai chiều
```

### 4. Quy trình kiểm tra & phát hành tự động (CI/CD)

```mermaid
flowchart LR
    Push["Đẩy mã nguồn mới"] --> CI["Tự động kiểm tra lỗi & chạy test"]
    CI -->|"Khi cập nhật bản mới"| Docker["Đóng gói hệ thống (Docker)"]
    Docker --> Release["Tự động phát hành phiên bản mới"]
```

---

## Công nghệ sử dụng

- **Framework:** NestJS 11, TypeScript 5
- **Database & Cache:** MongoDB 7 (Replica Set `rs0` hỗ trợ Transactions), Mongoose 9, Redis 7 (`ioredis`)
- **Storage & Realtime:** MinIO (`@aws-sdk/client-s3`), Socket.IO 4, LiveKit Server SDK
- **AI & Messaging:** OpenAI SDK (OpenAI-compatible), Firebase Admin (FCM), Nodemailer + Handlebars
- **Quality & CI/CD:** Jest, ESLint, Prettier, Docker Compose, GitHub Actions → GHCR & GitHub Releases

---

## Yêu cầu môi trường

- **Chạy bằng Docker (khuyên dùng):** Docker Desktop / Docker Engine + Docker Compose v2
- **Chạy local trực tiếp:** Node.js `>= 22.12.0`, npm, MongoDB 7 (Replica Set `rs0`), Redis 7, MinIO

---

## Khởi chạy nhanh với Docker Compose

```bash
cp .env.example .env
# Điền các biến bí mật cần thiết trong .env (JWT, LiveKit, Firebase, Mail, AI_*)

docker compose up -d --build
docker compose logs -f --tail=50 backend
```

Stack Docker khởi tạo đầy đủ 4 service:
- `lovesync-be` (`:8080`) — REST API (`/api`) & Socket.IO (`/chat`, `/discovery`, `/calls`, `/locations`)
- `lovesync-mongo` (`:27017`) — MongoDB 7 Single-Node Replica Set `rs0`
- `lovesync-redis` (`:6379`) — Cache AI Compatibility, OTP & Presence
- `lovesync-minio` (`:9000` API / `:9001` Console) — Lưu trữ ảnh & tệp đính kèm

Hoặc kéo trực tiếp image đã build sẵn từ **GitHub Container Registry (GHCR)**:

```bash
docker pull ghcr.io/lovesync-app/lovesync-be:latest
```

---

## Cài đặt & Chạy Local (không Docker)

```bash
npm ci
cp .env.example .env

# Development (watch mode)
npm run start:dev

# Production build
npm run build
npm run start:prod
```

## Scripts kiểm thử & chất lượng mã nguồn

```bash
npm run lint      # ESLint check & auto-fix
npm run format    # Prettier format
npm run test      # Jest unit tests
npm run test:e2e  # E2E tests
npm run test:cov  # Test coverage
```

---

## Tài liệu API

- [Authentication](docs/authentication.md)
- [Discovery & AI Matching (V2)](docs/discovery-ai-matching.md)
- [Calendar events](docs/calendar-events.md)
- [Chat timeline](docs/chat-timeline.md)
- [E2EE messaging](docs/e2ee-messaging.md)
- [LiveKit calls](docs/livekit-calls.md)
- [Location sharing](docs/location-sharing.md)
- [Memories](docs/memories.md)

## Cấu trúc thư mục

```text
src/
  config/       Cấu hình môi trường, MongoDB, Redis, MinIO, Mail, Firebase, CORS
  modules/      auth, users, couples, discovery, chat, calls, calendar, albums,
                locations, e2ee, notifications, presence, device, uploads, mail, seed
  main.ts       Bootstrap NestJS app
.github/        GitHub Actions CI/CD (Lint, Test, Docker GHCR & GitHub Release)
docs/           Tài liệu đặc tả API theo từng tính năng
```

---

## License

Dự án được phát hành theo giấy phép [MIT License](./LICENSE).
