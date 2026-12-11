# AGENTS.md — LoveSync-BE (NestJS Backend)

Hướng dẫn làm việc dành cho AI coding agents trong repository `LoveSync-BE`.

---

## 1. Tổng quan Kiến trúc & Tech Stack

- **Runtime & Framework:** Node.js `>=22.12.0` (khuyến nghị Node 22 LTS hoặc 24 LTS để tương thích hoàn toàn với Jest 30), NestJS 11, TypeScript `5.7`.
- **Database & Cache:** MongoDB (`@nestjs/mongoose` + `mongoose`), Redis (`ioredis`).
- **Realtime & Media:** Socket.IO (`@nestjs/websockets`, `@nestjs/platform-socket.io`), LiveKit Server SDK (`livekit-server-sdk`), MinIO S3-compatible storage (đang chuyển đổi thay thế `cloudinary`).
- **Notification & Mail:** Firebase Admin (`firebase-admin` / FCM), Nodemailer + Handlebars (`@nestjs-modules/mailer`).
- **Auth & Validation:** Passport JWT (`passport-jwt`), `bcrypt`, `class-validator`, `class-transformer`.

### Cấu trúc Thư mục Chính
- `src/config/`: Cấu hình `dotenv`, `mongo`, `redis`, `mail`.
- `src/modules/`: Các domain module độc lập:
  - `auth`, `users`, `couples`, `device`, `chat`, `e2ee`, `calls`, `albums`, `calendar`, `locations`, `notifications`, `uploads`, `mail`.
- `docs/`: Đặc tả kỹ thuật từng phân hệ (`authentication.md`, `calendar-events.md`, `chat-timeline.md`, `e2ee-messaging.md`, `livekit-calls.md`, `location-sharing.md`, `memories.md`).
- `test/`: Cấu hình và test e2e (`jest-e2e.json`).
- `.env.example`: Danh sách đầy đủ biến môi trường (cổng mặc định `PORT=8080`, `API_PREFIX=api`).

---

## 2. Lệnh Build, Lint & Test

```powershell
npm ci              # Cài đặt dependencies theo package-lock.json
npm run start:dev   # Chạy dev server (watch mode)
npm run build       # Biên dịch NestJS (nest build)
npm run lint        # Kiểm tra và tự sửa lỗi ESLint
npm run format      # Format code bằng Prettier
npm run test        # Chạy unit tests (Jest)
npm run test:e2e    # Chạy end-to-end tests
```

---

## 3. Quy chuẩn Sử dụng Skills trong `LoveSync-BE/.agent/`

Thư mục `.agent/` hiện có 3 skill. Khi kích hoạt, tuân thủ các điều chỉnh phù hợp với dự án **LoveSync-BE (NestJS/TypeScript)** sau đây:

### 3.1. `git-conventions` (`.agent/git-conventions/SKILL.md`)
- **Phạm vi:** Tạo nhánh, viết commit message, soạn tiêu đề và mô tả Pull Request.
- **Áp dụng cho LoveSync-BE:**
  - Dùng chuẩn **Conventional Commits**: `<type>(<scope>): <Mô tả ngắn gọn>` (VD: `feat(chat): Bổ sung phân trang cursor cho timeline tin nhắn`).
  - `<scope>` lấy theo tên module trong `src/modules/` (`auth`, `couple`, `chat`, `e2ee`, `call`, `album`, `calendar`, `location`, `notification`, `upload`, `user`, `device`).
  - **Mã Task (`#<task-id>` / `#SPRINT-<N>`):** Chỉ bắt buộc gắn khi dự án đang kết nối Jira hoặc làm việc theo Sprint; nếu phát triển độc lập không dùng Jira thì **tùy chọn** (không tự bịa mã `SCRUM-xx`).
  - Luôn hiển thị tên nhánh / commit message đề xuất để người dùng xác nhận trước khi thực thi `git commit` hoặc `git checkout -b`.

### 3.2. `javadoc-vi` → Quy đổi sang **TSDoc / JSDoc Tiếng Việt** (`.agent/javadoc-vi/SKILL.md`)
- **Lưu ý quan trọng:** File `.agent/javadoc-vi/SKILL.md` gốc được viết cho Java microservices (`Project Nexus`), **không dùng trực tiếp cú pháp Java** (`{@code}`, `{@link}`, `src/main/java`) trong dự án này.
- **Cách áp dụng chuẩn cho NestJS / TypeScript:**
  - Giữ nguyên **tinh thần và quy tắc an toàn** của skill: **tuyệt đối không thay đổi logic, chữ ký hàm, decorator (`@Controller`, `@Get`, `@UseGuards`...) hay `import`** khi chỉ được yêu cầu viết/Việt hóa chú thích tài liệu.
  - Dùng chuẩn **TSDoc / JSDoc (`/** ... */`) tiếng Việt** cho các `class`, `method` public trong `Controller`, `Service`, `Gateway`, `Guard`, `DTO` quan trọng.
  - Bỏ qua getter/setter đơn giản, constructor DI chỉ inject dependency đã tự giải thích tên.
  - Giữ nguyên thuật ngữ kỹ thuật phổ biến bằng tiếng Anh (`JWT`, `DTO`, `Guard`, `Gateway`, `Socket.IO`, `LiveKit`, `FCM`, `E2EE`, `Webhook`, `Redis`, `TTL`, `Payload`).

### 3.3. `srs-writer` (`.agent/srs-writer/SKILL.md`)
- Đồng bộ với `.agent/srs-writer/SKILL.md` ở Root. Ưu tiên đọc `LoveSync-BE/docs/*.md`, `.env.example`, và `src/modules/*` trước khi phỏng vấn khai thác yêu cầu bổ sung.

---

## 4. Nguyên tắc Viết Code Backend

1. **Ranh giới Module:** Mỗi tính năng nằm gọn trong `src/modules/<domain>/`. Không import trực tiếp Mongoose Model của module khác mà đi qua `Service` được export.
2. **Validate & DTO:** Mọi request body/query/param phải có DTO dùng `class-validator` / `class-transformer`; không tin tưởng dữ liệu thô từ client.
3. **Bảo mật dữ liệu cặp đôi:** Mọi API thao tác trên tài nguyên cặp đôi (`chat`, `albums`, `calendar`, `locations`, `calls`, `e2ee`) phải xác minh user hiện tại thực sự thuộc cặp đôi (`coupleId`) đó.
4. **Cập nhật tài liệu:** Khi thay đổi contract API/Socket hoặc biến môi trường, cập nhật đồng thời file tương ứng trong `docs/` và `.env.example`.
