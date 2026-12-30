# Finance Management Monorepo

> Ứng dụng web quản lý tài chính cá nhân toàn diện — theo dõi ví tiền, danh mục thu/chi, giao dịch, chuyển khoản nội bộ, thống kê tổng hợp theo tháng và nhập sao kê ngân hàng từ file PDF.

---

## 📌 Overview

**Finance Management** giúp người dùng cá nhân quản lý dòng tiền hằng ngày một cách tập trung và trực quan:

- **Quản lý đa ví**: Hỗ trợ nhiều loại ví (`CASH`, `BANK`, `E_WALLET`, `CREDIT_CARD`), theo dõi số dư thực tế theo thời gian thực (cho phép số dư âm).
- **Danh mục thu / chi**: Tùy chỉnh danh mục (`INCOME`, `EXPENSE`) kèm icon, màu sắc và hỗ trợ lưu trữ (`archived`).
- **Giao dịch & Chuyển khoản**: Ghi nhận thu nhập (`INCOME`), chi tiêu (`EXPENSE`) và chuyển khoản giữa các ví (`TRANSFER`) với cơ chế cập nhật số dư an toàn.
- **Dashboard thống kê**: Tổng hợp tổng số dư, tổng thu, tổng chi, thu nhập ròng, cơ cấu theo danh mục và danh sách giao dịch gần nhất theo tháng/múi giờ.
- **Nhập sao kê PDF**: Tải lên file sao kê PDF, tự động trích xuất sang Markdown bằng `markitdown[pdf]`, gợi ý danh mục, phát hiện trùng lặp và xác nhận nhập hàng loạt.

---

## 🚀 Architecture & Tech Stack

Dự án được tổ chức theo mô hình **pnpm monorepo**:

| Application / Package | Framework / Tech | Description |
| :--- | :--- | :--- |
| **`apps/api`** | [NestJS 11](https://nestjs.com/), [Prisma ORM 6](https://www.prisma.io/), [Aiven Cloud PostgreSQL](https://aiven.io/), `markitdown[pdf]` | RESTful API server với JWT + Refresh Token Rotation, Swagger tại `/docs` và parser sao kê PDF. |
| **`apps/web`** | [Next.js 15](https://nextjs.org/) (App Router), [React 19](https://react.dev/), [Tailwind CSS](https://tailwindcss.com/), [TanStack Query](https://tanstack.com/query) | Ứng dụng web responsive cho Dashboard, Ví, Danh mục, Giao dịch và Import sao kê PDF. |
| **`packages/shared-types`** | TypeScript (`@finance/shared-types`) | Enums, DTOs và response interfaces dùng chung giữa Backend & Frontend. |

---

## ✨ Core Features

- 🔐 **Authentication**: Đăng ký, đăng nhập, cấp phát JWT Access Token + Refresh Token Rotation (bảng `RefreshToken`), đăng xuất và lấy thông tin người dùng hiện tại (`GET /api/auth/me`).
- 👛 **Wallets (`/wallets`)**: Tạo, xem, chỉnh sửa, lưu trữ ví; hỗ trợ số dư ban đầu và tự động tính tổng số dư toàn tài khoản.
- 🏷️ **Categories (`/categories`)**: Quản lý danh mục thu/chi với icon, màu sắc và trạng thái mặc định/lưu trữ.
- 💸 **Transactions (`/transactions`)**: Tạo/sửa/xóa giao dịch thu, chi, chuyển khoản; lọc theo thời gian, loại giao dịch, ví, danh mục và phân trang.
- 📊 **Dashboard (`/`)**: Tổng quan thu/chi theo tháng, biểu đồ cơ cấu danh mục và các giao dịch gần đây.
- 📄 **PDF Statement Import (`/statements/import`)**: Upload file PDF sao kê (`POST /api/statements/parse-pdf`), xem trước các dòng giao dịch được phân tích và import vào ví (`POST /api/statements/import`).

---

## 🛠️ Prerequisites

- **Node.js**: `v18.x` hoặc `v20.x`+ (Docker sử dụng `node:24-alpine`)
- **pnpm**: `v9.x`+ (`npm install -g pnpm`)
- **PostgreSQL**: Aiven Cloud PostgreSQL (khuyến nghị) hoặc PostgreSQL local
- **Python 3 + `markitdown[pdf]`** *(nếu chạy API trực tiếp ngoài Docker và dùng tính năng parse PDF sao kê)*
- **Docker & Docker Compose** *(tùy chọn, đã tích hợp sẵn `markitdown[pdf]` trong `apps/api/Dockerfile`)*

---

## 📦 Getting Started

### 1. Cài đặt dependencies

```bash
pnpm install
```

### 2. Cấu hình biến môi trường

Sao chép file mẫu và điền thông tin kết nối thực tế của bạn:

```bash
cp .env.example .env
```

Ví dụ cấu trúc `.env` (sử dụng Aiven Cloud PostgreSQL với SSL):

```env
PORT=3000
NODE_ENV=development
CORS_ORIGIN=http://localhost:3001

# Aiven Cloud PostgreSQL (hoặc PostgreSQL local)
DATABASE_URL="postgres://<user>:<password>@<host>:<port>/<database>?sslmode=require"

# JWT Authentication (thay bằng chuỗi bí mật ngẫu nhiên mạnh ở môi trường thật)
JWT_SECRET="<your-jwt-secret>"
JWT_EXPIRES_IN="1d"
JWT_REFRESH_SECRET="<your-jwt-refresh-secret>"
JWT_REFRESH_EXPIRES_IN="7d"
```

### 3. Tạo Prisma Client & chạy Migration

```bash
# Build shared types
pnpm build:shared

# Generate Prisma Client
pnpm --filter api prisma:generate

# Áp dụng migrations lên database
pnpm --filter api exec prisma migrate deploy
```

*(Nếu phát triển local và cần tạo migration mới, dùng `pnpm --filter api prisma:migrate`.)*

### 4. Chạy ứng dụng (Development)

Chạy đồng thời **NestJS API** (port `3000`) và **Next.js Web** (port `3001`):

```bash
pnpm dev
```

Hoặc chạy riêng từng service:

```bash
# Chỉ chạy NestJS API
pnpm dev:api

# Chỉ chạy Next.js Web
pnpm dev:web
```

- **API Endpoint**: `http://localhost:3000/api`
- **Swagger OpenAPI Docs**: `http://localhost:3000/docs`
- **Web Interface**: `http://localhost:3001`

---

## 🐳 Docker Deployment

`docker-compose.yml` khởi chạy 2 services `api` (port `3000`, đọc cấu hình từ `.env`) và `web` (port `3001`, trỏ `NEXT_PUBLIC_API_URL` tới `http://localhost:3000/api`):

```bash
# Build và khởi chạy toàn bộ stack ở chế độ nền
docker compose up -d --build

# Xem logs
docker compose logs -f
```

---

## 📜 Available Scripts

Từ thư mục gốc của monorepo:

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Chạy đồng thời NestJS API (`:3000`) và Next.js Web (`:3001`). |
| `pnpm build` | Build toàn bộ workspace (`@finance/shared-types`, `api`, `web`). |
| `pnpm lint` | Chạy ESLint trên toàn monorepo (`--max-warnings=0`). |
| `pnpm format` | Format code bằng Prettier (`ts`, `tsx`, `js`, `json`, `md`). |
| `pnpm --filter api test` | Chạy unit test Jest cho backend `apps/api`. |
| `pnpm --filter web lint` | Chạy Next.js ESLint cho `apps/web`. |

---

## 📚 Project Documentation

- 🏗️ [System Architecture](./architecture.md): Kiến trúc tổng thể, sơ đồ luồng xử lý, cấu trúc thư mục, mô hình dữ liệu Prisma và hướng dẫn deploy.
- 📋 [Project Context](./docs/project-context.md): Ngữ cảnh kỹ thuật, convention và quy ước làm việc của dự án.
- 📝 [Feature Specs](./docs/specs/): Danh sách đặc tả kỹ thuật (`SPEC-*.md`) và báo cáo triển khai (`SPEC-*.report.md`).

---

## 📄 License

Private / Proprietary repository. All rights reserved.
