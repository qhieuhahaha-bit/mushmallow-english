# Mushmallow English

Nền tảng học tiếng Anh phổ thông (lớp 6–12) và luyện thi IELTS (Beginner → Advanced).
Kế hoạch tổng thể: [`docs/PLAN.md`](docs/PLAN.md) · Hệ thống thiết kế: [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md)

## Chạy trên máy

Cần Node.js 20.9 trở lên.

```bash
npm install
npm run dev        # http://localhost:3000
```

## Lệnh thường dùng

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy bản phát triển |
| `npm run build` / `npm start` | Build và chạy bản production |
| `npm run check` | Lint + kiểm tra kiểu + unit test |
| `npm run test:e2e` | Kiểm thử trên trình duyệt (cần `npm run build` trước) |
| `npm run format` | Định dạng code bằng Prettier |

## Cấu trúc

```
content/            Nội dung học (JSON, kiểm tra bằng schema Zod) — không viết nội dung trong component
src/app/            Các trang (App Router). (app)/ là phần có sidebar
src/components/ui/  Thành phần giao diện nền (theo mẫu shadcn/ui, dùng Radix UI)
src/components/     content/ (khối bài học), vocab/, layout/, states/, dashboard/
src/lib/            navigation (cấu trúc trang), content/schema (schema nội dung), theme, search
tests/unit/         Vitest
tests/e2e/          Playwright
```

## Tiến độ

- [x] Phase 1: Project Setup & Design System
- [ ] Phase 2: Authentication & Database
- [ ] Phase 3–9: xem `docs/PLAN.md`
