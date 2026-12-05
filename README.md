# Mushmallow English

Nền tảng học tiếng Anh phổ thông (lớp 6–12) và luyện thi IELTS (Beginner → Advanced).
Kế hoạch tổng thể: [`docs/PLAN.md`](docs/PLAN.md) · Hệ thống thiết kế: [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md)

## Chạy trên máy

Cần Node.js 20.9 trở lên.

```bash
npm install
npm run dev        # http://localhost:3000
```

Không có biến môi trường thì trang vẫn chạy cho khách (chưa đăng nhập được). Để bật tài khoản, chép `.env.example` thành `.env.local` và điền thông tin Supabase theo [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md).

## Lệnh thường dùng

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy bản phát triển |
| `npm run build` / `npm start` | Build và chạy bản production |
| `npm run check` | Lint + kiểm tra kiểu + unit test + kiểm tra nội dung |
| `npm run test:e2e` | Kiểm thử trên trình duyệt (tự build bản thử nghiệm) |
| `npm run db:test` | Chạy migration và test phân quyền (RLS) trên PostgreSQL cục bộ |
| `npm run content:validate` | Kiểm tra mọi file trong `content/` |
| `npm run content:seed` | Nạp `content/` vào database (cần `DATABASE_URL`) |
| `npm run format` | Định dạng code bằng Prettier |

## Cấu trúc

```
content/            Nội dung học (JSON, kiểm tra bằng schema Zod) — không viết nội dung trong component
src/app/            Các trang (App Router). (app)/ là phần có sidebar
src/components/ui/  Thành phần giao diện nền (theo mẫu shadcn/ui, dùng Radix UI)
src/components/     content/ (khối bài học), vocab/, layout/, states/, dashboard/
src/lib/            navigation (cấu trúc trang), content/ (schema, kiểm tra), auth/, supabase/, theme, search
src/proxy.ts        Làm mới phiên đăng nhập, chặn trang cá nhân với khách
supabase/           migrations/ (bảng, RLS, hàm tìm kiếm) và tests/ (test phân quyền)
scripts/            content-validate, content-seed, db-test
tests/unit/         Vitest
tests/e2e/          Playwright
```

## Tiến độ

- [x] Phase 1: Project Setup & Design System
- [x] Phase 2: Authentication & Database (chờ kết nối Supabase thật)
- [ ] Phase 3–9: xem `docs/PLAN.md`
