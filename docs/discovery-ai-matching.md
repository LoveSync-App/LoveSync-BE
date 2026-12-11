# Discovery, AI Matchmaking & Match Chat (V2)

Tài liệu đặc tả tính năng **Tìm bạn hợp gu cùng AI (Single Discovery)**, **Match Chat Realtime**, **Chính thức ghép đôi (Couple Upgrade)** và **Mock Data Seeding** trong `LoveSync-BE`.

---

## 1. Kiến trúc AI Matchmaker chuẩn OpenAI (3 lớp)

- Service: `src/modules/discovery/services/ai-matchmaker.service.ts`
- Cấu hình `.env`:
  - `AI_BASE_URL` (mặc định `https://api.openai.com/v1` — tương thích OpenAI, Gemini OpenAI-compat, Groq, OpenRouter, Ollama)
  - `AI_API_KEY` (nếu để trống, tự động chuyển sang **rule-based fallback** để hệ thống luôn hoạt động ổn định)
  - `AI_MODEL` (mặc định `gpt-4o-mini`), `AI_TIMEOUT_MS` (mặc định `12000`)
- 3 lớp AI:
  1. **Layer 1 (`generateVibePersona`):** Chạy 1 lần khi lưu hồ sơ & 6 câu Quiz → lưu `aiPersona` vào MongoDB.
  2. **Layer 2 (`scoreCandidates`):** Chấm `% Hợp gu` (50–99) + 1 câu lý do tiếng Việt, cache theo cặp user trên Redis (`discovery:compat:<minId>:<maxId>`, TTL 24h).
  3. **Layer 3 (`generateIcebreakers`):** Sinh 3 câu mở lời trung tính tiếng Việt khi 2 người Match.

---

## 2. REST API Endpoints (`/api/discovery`, yêu cầu `JwtAuthGuard`)

| Method | Endpoint | Mô tả |
| :--- | :--- | :--- |
| `GET` | `/api/discovery/quiz-questions` | Lấy 6 câu hỏi tính cách/hẹn hò & danh sách thẻ sở thích gợi ý |
| `GET` | `/api/discovery/profile/me` | Kiểm tra & lấy hồ sơ Discovery của user hiện tại (`hasProfile`) |
| `PUT` | `/api/discovery/profile` | Tạo/cập nhật hồ sơ + 6 câu Quiz → sinh `aiPersona` (Layer 1) |
| `PATCH` | `/api/discovery/preferences` | Cập nhật bộ lọc (`interestedIn`, `minAge`, `maxAge`, `maxDistanceKm`, `isVisible`, `province`) |
| `PATCH` | `/api/discovery/location` | Cập nhật tọa độ GeoJSON `[lng, lat]` (`2dsphere` index) & tỉnh/thành |
| `GET` | `/api/discovery/feed?limit=15` | Lấy danh sách thẻ quẹt xếp hạng theo `% Hợp gu` (loại trừ bản thân, đã quẹt, và user đang có Couple `ACTIVE`) |
| `POST` | `/api/discovery/swipes` | Gửi `LIKE`/`PASS`; nếu 2 chiều `LIKE` tự tạo `Match`, emit `match:created` + FCM |
| `GET` | `/api/discovery/likes-received` | Danh sách **Ai đã thích bạn** (chưa quẹt lại) kèm `% Hợp gu` |
| `GET` | `/api/discovery/matches` | Danh sách các phòng Match đang `ACTIVE` |
| `GET` | `/api/discovery/matches/:matchId/messages` | Lấy lịch sử tin nhắn, 3 `aiIcebreakers` và trạng thái `coupleRequestBy` |
| `POST` | `/api/discovery/matches/:matchId/messages` | Gửi tin nhắn `TEXT`/`IMAGE` → emit Socket.IO + gửi FCM ẩn nội dung |
| `DELETE` | `/api/discovery/matches/:matchId` | Hủy Match (`UNMATCHED`) |
| `POST` | `/api/discovery/matches/:matchId/couple-request` | Xác nhận 2 chiều **Chính thức ghép đôi** → chạy **MongoDB Transaction** tạo `Couple` + `CouplePeriod` + `CalendarEvent`, đặt `Match = UPGRADED_TO_COUPLE`, `ARCHIVED` các match còn lại và ẩn `DiscoveryProfile` |

---

## 3. Socket.IO Namespace (`/discovery`)

- Xác thực JWT qua `auth.token`, `query.token` hoặc header `Authorization: Bearer <token>`.
- Client events: `match:join`, `match:leave`, `match:typing`.
- Server events: `discovery:ready`, `match:created`, `match:new_message`, `match:couple_request`, `match:couple_upgraded`, `match:unmatched`.

---

## 4. Idempotent Mock Data Seeding (`MockDataModule`)

- Bật bằng `ENABLE_MOCK_DATA=true` trong `.env` (tự động bị chặn khi `NODE_ENV=production`).
- Kiểm tra tồn tại theo `email` / `userId` / `pairKey` trước khi chèn nên **không bao giờ tạo trùng**.
- Tạo sẵn **12 hồ sơ đơn thân** (`*@mock.lovesync.dev`) và **1 tài khoản demo** (`demo@mock.lovesync.dev` / `Mock@123456`) có sẵn 3 lượt `LIKE` nhận được + 1 phòng Match Chat mẫu.
