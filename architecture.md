# Architecture — Finance Management

## 1. Tổng quan dự án

**Finance Management** là ứng dụng web quản lý tài chính cá nhân cho phép người dùng quản lý nhiều ví tiền, phân loại danh mục thu/chi, ghi nhận giao dịch (thu nhập, chi tiêu, chuyển khoản nội bộ), xem báo cáo tổng hợp theo tháng và nhập giao dịch hàng loạt từ sao kê PDF.

Hệ thống được xây dựng theo kiến trúc **pnpm Monorepo**, chia sẻ hợp đồng dữ liệu (`@finance/shared-types`) giữa Backend (`apps/api` — NestJS + Prisma + PostgreSQL) và Frontend (`apps/web` — Next.js App Router + React Query).

---

## 2. Tech Stack

| Thành phần | Công nghệ / Phiên bản | Vai trò |
| :--- | :--- | :--- |
| **Monorepo & Package Manager** | `pnpm` workspaces, TypeScript `^5.7.3`, Node.js `v18+`/`v20+` (`node:24-alpine` trong Docker) | Quản lý đa package (`apps/*`, `packages/*`), chia sẻ types đồng bộ |
| **Backend (`apps/api`)** | NestJS `^11.0.1`, Express, `@nestjs/config` `^4.0.0`, `@nestjs/jwt` `^11.0.2`, `@nestjs/swagger` `^11.0.3` | RESTful API server (`/api/*`), OpenAPI docs tại `/docs`, JWT Auth, Validation |
| **ORM & Database** | Prisma ORM `^6.3.0` (`@prisma/client`), Aiven Cloud PostgreSQL (`?sslmode=require`) | Truy xuất dữ liệu an toàn kiểu, migration quản lý schema |
| **PDF Statement Parser** | Python 3 + `markitdown[pdf]` (`MarkItDownConverterService`) | Chuyển đổi file PDF sao kê ngân hàng sang Markdown để bóc tách giao dịch |
| **Security & Validation (API)** | `bcrypt` `^6.0.0`, `class-validator` `^0.14.1`, `class-transformer` `^0.5.1` | Hash mật khẩu, DTO validation, serialization |
| **Frontend (`apps/web`)** | Next.js `^15.1.7` (App Router), React `^19.0.0`, Tailwind CSS `^3.4.17` | Giao diện responsive cho máy tính và di động |
| **State & Form (Web)** | `@tanstack/react-query` `^5.66.0`, `react-hook-form` `^7.54.2`, `zod` `^3.24.1`, `lucide-react` `^0.475.0` | Cache/sync server state, validate form, icon UI |
| **Shared (`packages/shared-types`)** | TypeScript (`@finance/shared-types`) | Chia sẻ enums, DTOs và response interfaces giữa API và Web |
| **Testing & Code Quality** | Jest `^29.7.0`, Supertest `^7.0.0`, ESLint `^9.20.0` (`--max-warnings=0`), Prettier `^3.5.0`, Husky + lint-staged | Unit test backend (`*.spec.ts`), kiểm tra kiểu (`strict`), format tự động |
| **Containerization** | Docker (`apps/api/Dockerfile`, `apps/web/Dockerfile`), `docker-compose.yml` | Chạy đồng bộ môi trường dev/production |

---

## 3. Kiến trúc tổng thể

```mermaid
flowchart LR
    Browser["Trình duyệt (Desktop / Mobile)"] -->|"HTTP :3001"| Web["Next.js Web (apps/web)"]
    Browser -->|"REST JSON /api/* (:3000)"| Api["NestJS API (apps/api)"]
    Api -->|"Prisma Client (SSL)"| DB[("Aiven Cloud PostgreSQL")]
    Api -->|"CLI subprocess"| Parser["markitdown[pdf] (Python)"]
    Shared["@finance/shared-types"] -.->|"Enums & DTOs"| Web
    Shared -.->|"Enums & DTOs"| Api
```

### Luồng xử lý một Request trên API

1. **CORS & Global Prefix**: Toàn bộ endpoint API dùng prefix `/api` (Swagger tại `/docs`), cấu hình CORS theo `CORS_ORIGIN` và `NODE_ENV`.
2. **Authentication (`JwtAuthGuard`)**: Trích xuất `Bearer <accessToken>` từ header `Authorization`, xác thực qua `ITokenService` (`JwtTokenService`), gắn thông tin người dùng vào `request` cho decorator `@CurrentUser()`.
3. **Validation (`ValidationPipe`)**: Bật `whitelist: true`, `transform: true`, `forbidNonWhitelisted: true` với `enableImplicitConversion: true`.
4. **Controller → Use Case → Repository**:
   - Controller nhận request và kiểm tra DTO, ủy quyền xử lý cho Use Case tương ứng.
   - Use Case thực thi logic nghiệp vụ (và kiểm tra quyền sở hữu `userId` trên tài nguyên `Wallet`, `Category`, `Transaction`).
   - Repository (`Prisma*Repository`) giao tiếp với PostgreSQL qua `PrismaService` (`@Global()`).
5. **Response & Exception Handling**:
   - Thành công: `TransformInterceptor` chuẩn hóa response thành `{ success: true, data, meta: { timestamp, path } }`.
   - Lỗi: `AllExceptionsFilter` bắt mọi exception, ánh xạ lỗi Prisma/Aiven qua `mapDatabaseException` (`503`/`504`/`409`/`404`/`400`), ghi log qua `AppLogger` và trả `{ success: false, error: { statusCode, message, code, details }, meta }`.

---

## 4. Cấu trúc thư mục Monorepo

```text
finance-management/
├── apps/
│   ├── api/
│   │   ├── Dockerfile                 # Multi-stage: base (Python + markitdown[pdf]), development, builder, production
│   │   ├── prisma/
│   │   │   ├── schema.prisma          # Định nghĩa models & enums PostgreSQL
│   │   │   └── migrations/            # Lịch sử SQL migrations
│   │   └── src/
│   │       ├── auth/                  # Đăng ký, đăng nhập, refresh token, logout, me, forgot-password
│   │       ├── wallets/               # CRUD ví, tổng hợp số dư
│   │       ├── categories/            # CRUD danh mục thu/chi
│   │       ├── transactions/          # CRUD giao dịch thu/chi/chuyển khoản & phân trang
│   │       ├── dashboard/             # Tổng hợp số dư, thu/chi theo tháng & breakdown danh mục
│   │       ├── statements/            # Parse PDF sao kê (markitdown[pdf]) & import hàng loạt
│   │       ├── prisma/                # PrismaModule (@Global) & PrismaService
│   │       ├── common/                # env.validation.ts, AllExceptionsFilter, TransformInterceptor, AppLogger
│   │       ├── app.controller.ts      # GET /api/health
│   │       ├── app.module.ts
│   │       └── main.ts                # Bootstrap, CORS, Global Prefix, Swagger, ShutdownHooks
│   └── web/
│       ├── Dockerfile                 # Multi-stage: base, development, builder, production
│       └── src/
│           ├── app/
│           │   ├── page.tsx           # Dashboard tổng quan tài chính (/)
│           │   ├── wallets/page.tsx   # Quản lý ví tiền (/wallets)
│           │   ├── categories/page.tsx # Quản lý danh mục (/categories)
│           │   ├── transactions/page.tsx # Danh sách & lọc giao dịch (/transactions)
│           │   ├── statements/import/page.tsx # Nhập sao kê PDF (/statements/import)
│           │   ├── login/page.tsx     # Đăng nhập (/login)
│           │   └── register/page.tsx  # Đăng ký (/register)
│           ├── components/            # AppShell, CategoryBreakdownChart, ConfirmDialog, TransactionModal
│           ├── lib/                   # api.ts (single-flight refresh lock), format.ts, icons.tsx
│           └── providers/             # QueryClientProvider
├── packages/
│   └── shared-types/src/index.ts      # Enums & DTO/Response interfaces dùng chung (@finance/shared-types)
├── docs/
│   ├── project-context.md             # Ngữ cảnh dự án cho đội agent
│   └── specs/                         # Đặc tả tính năng (SPEC-*.md) và báo cáo (SPEC-*.report.md)
├── docker-compose.yml                 # Chạy api (:3000) và web (:3001)
└── .env.example                       # Biến môi trường mẫu
```

---

## 5. Kiến trúc Backend (`apps/api`)

Backend áp dụng **Clean Architecture theo Feature Module**. Mỗi module nghiệp vụ (`auth`, `wallets`, `categories`, `transactions`, `dashboard`, `statements`) được tổ chức thành các lớp:

- **`domain/`**: Entities, domain exceptions và Repository Interfaces (`Symbol` injection tokens).
- **`application/`**: DTOs (`class-validator` + `@nestjs/swagger`) và Use Cases đơn nhiệm (`*UseCase`).
- **`infrastructure/`**: Cài đặt Repository bằng Prisma (`Prisma*Repository`), guards (`JwtAuthGuard`), hashing (`BcryptPasswordHasher`), token service (`JwtTokenService`), và `MarkItDownConverterService`.
- **`presentation/`**: Controllers RESTful và decorators (`@CurrentUser`).

### Các Endpoints chính (`/api`)

- **Health**: `GET /api/health`
- **Auth (`/api/auth`)**: `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`, `GET /me`, `POST /forgot-password`
- **Wallets (`/api/wallets`)**: `POST /`, `GET /`, `GET /:id`, `PATCH /:id`, `DELETE /:id`
- **Categories (`/api/categories`)**: `POST /`, `GET /`, `GET /:id`, `PATCH /:id`, `DELETE /:id`
- **Transactions (`/api/transactions`)**: `POST /`, `GET /`, `GET /:id`, `PATCH /:id`, `DELETE /:id`
- **Dashboard (`/api/dashboard`)**: `GET /summary`
- **Statements (`/api/statements`)**: `POST /parse-pdf`, `POST /import`

### Các cơ chế nổi bật

- **Refresh Token Rotation (RTR)**: Bảng `RefreshToken` lưu token, `expiresAt`, `isRevoked`. `JWT_SECRET` và `JWT_REFRESH_SECRET` được cấu hình tách biệt.
- **Environment Validation**: `validateEnv` trong `apps/api/src/common/config/env.validation.ts` kiểm tra bắt buộc `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET` và tính hợp lệ của `PORT` khi khởi động.
- **Database Error Mapping**: `prisma-exception.mapper.ts` ánh xạ các mã lỗi PostgreSQL/Prisma (`P1000–P1017`, `P2002`, `P2003`, `P2024`, `P2025`, `P2037`, `PrismaClientValidationError`) sang HTTP status an toàn (`503`, `504`, `409`, `404`, `400`).
- **Graceful Shutdown**: `main.ts` bật `app.enableShutdownHooks()` để `PrismaService.onModuleDestroy()` đóng kết nối DB sạch sẽ khi container dừng.

---

## 6. Kiến trúc Frontend (`apps/web`)

- **Routing (Next.js App Router)**:
  - Public: `/login`, `/register`.
  - Protected (bọc bởi `AppShell`): `/` (Dashboard), `/wallets`, `/categories`, `/transactions`, `/statements/import`.
- **API Client (`apps/web/src/lib/api.ts`)**:
  - Tự động đính kèm `Authorization: Bearer <accessToken>` từ `localStorage`.
  - **Single-flight Refresh Lock**: Khi nhiều request đồng thời nhận `401`, chỉ một request `POST /auth/refresh` được thực thi; các request còn lại chờ chung kết quả rồi retry.
  - Tự động xóa token và chuyển hướng về `/login` khi phiên đăng nhập hết hạn hoặc không hợp lệ.

---

## 7. Mô hình dữ liệu (PostgreSQL / Prisma)

Định nghĩa trong `apps/api/prisma/schema.prisma`:

### Enums

- **`WalletType`**: `CASH`, `BANK`, `E_WALLET`, `CREDIT_CARD`
- **`CategoryType`**: `INCOME`, `EXPENSE`
- **`TransactionType`**: `INCOME`, `EXPENSE`, `TRANSFER`

### Models

- **`User`**: Tài khoản người dùng (`id`, `email`, `password`, `displayName`, `createdAt`, `updatedAt`).
- **`RefreshToken`**: Token làm mới phục vụ RTR (`id`, `token`, `userId`, `expiresAt`, `isRevoked`).
- **`Wallet`**: Ví tiền của người dùng (`id`, `userId`, `name`, `type`, `initialBalance`, `balance`, `icon`, `color`, `archived`).
- **`Category`**: Danh mục thu/chi (`id`, `userId`, `name`, `type`, `icon`, `color`, `isDefault`, `archived`), ràng buộc unique `(userId, name, type)`.
- **`Transaction`**: Giao dịch tài chính (`id`, `userId`, `type`, `amount`, `walletId`, `toWalletId`, `categoryId`, `note`, `occurredAt`).

### Nguyên tắc ghi thu/chi & số dư

- Các trường tiền tệ (`initialBalance`, `balance`, `amount`) lưu dưới dạng **`BigInt`** (đơn vị đồng nguyên) để tránh sai số dấu phẩy động và hỗ trợ giá trị lớn.
- Hệ thống **cho phép số dư ví âm** (không chặn giao dịch chi tiêu/chuyển khoản khi số dư hiện tại nhỏ hơn số tiền giao dịch), phản ánh đúng thực tế ghi nhận nợ/thấu chi hoặc nhập dữ liệu chưa theo thứ tự thời gian.

---

## 8. Quy trình vận hành & Kiểm thử

- **Biến môi trường**: Sử dụng `.env` (tạo từ `.env.example`) cho API. Khi kết nối Aiven Cloud PostgreSQL, sử dụng `?sslmode=require` trong `DATABASE_URL`.
- **Kiểm tra chất lượng**:
  - Lint toàn monorepo: `pnpm lint` (`eslint . --max-warnings=0`)
  - Typecheck: `tsc -p apps/api/tsconfig.json --noEmit` và `tsc -p apps/web/tsconfig.json --noEmit`
  - Unit tests API: `pnpm --filter api test` (Jest)
  - Build toàn bộ: `pnpm build` (`shared-types` → `api` → `web`)

---

## 9. Cách thức Deploy

### 9.1. Chạy Development với Docker Compose

`docker-compose.yml` dùng stage `development` của `apps/api/Dockerfile` và `apps/web/Dockerfile`:

```bash
docker compose up -d --build
```

- Service `api` đọc biến môi trường từ `.env` và lắng nghe ở port `3000`.
- Service `web` lắng nghe ở port `3001` và mặc định trỏ `NEXT_PUBLIC_API_URL=http://localhost:3000/api`.

### 9.2. Deploy Production với Docker

- **`apps/api/Dockerfile` (`target: production`)**: Image `node:24-alpine` có cài sẵn Python 3 và `markitdown[pdf]`, chỉ cài production dependencies, chạy `prisma migrate deploy` trước khi khởi động `pnpm --filter api start:prod`.
- **`apps/web/Dockerfile` (`target: production`)**: Nhận `ARG NEXT_PUBLIC_API_URL` tại bước `next build`, sau đó chạy `pnpm --filter web start`.

```bash
# Build API production image
docker build -f apps/api/Dockerfile --target production -t finance-api:latest .

# Build Web production image (truyền URL API public lúc build)
docker build -f apps/web/Dockerfile --target production \
  --build-arg NEXT_PUBLIC_API_URL=https://your-domain.com/api \
  -t finance-web:latest .
```

> **Lưu ý bảo mật**: Không commit file `.env` hoặc thông tin kết nối thật lên Git. Sử dụng `JWT_SECRET` và `JWT_REFRESH_SECRET` khác nhau, và cấu hình `CORS_ORIGIN` rõ ràng khi `NODE_ENV=production`.
