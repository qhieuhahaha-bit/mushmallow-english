# Bật đồng bộ giữa các thiết bị

Ứng dụng dùng chung tài khoản và project Supabase với Mushmallow English. Làm ba bước dưới đây một lần.

## 1. Tạo bảng lưu tiến độ

Mở Supabase › **SQL Editor** › **New query**, dán toàn bộ nội dung file `supabase/migrations/20261224000100_chinese_progress.sql` (ở thư mục gốc của repo), dán tiếp đoạn sau vào cuối rồi bấm **Run**:

```sql
insert into supabase_migrations.schema_migrations (version, name)
values ('20261224000100', 'chinese_progress') on conflict do nothing;
```

Đoạn này báo cho công cụ cập nhật tự động biết bảng đã có. File chỉ thêm một bảng mới, không sửa bảng nào của Mushmallow English.

Nếu repo đã có secret `SUPABASE_DB_URL` thì bỏ qua bước này: gộp code vào `main` là bảng được tạo tự động.

## 2. Đưa ứng dụng lên Vercel

Tạo một project mới từ repo này và đặt **Root Directory** là `mushmallow-chinese`. Không cần biến môi trường. Vercel lấy code ở nhánh `main`; nếu phần này chưa được gộp vào `main` thì hãy gộp trước.

## 3. Cho phép địa chỉ mới

Supabase › **Authentication › URL Configuration › Redirect URLs**: thêm `https://dia-chi-cua-ban.vercel.app/**`. Thiếu bước này thì đăng nhập vẫn được, nhưng liên kết trong thư xác nhận sẽ mở trang Mushmallow English.

## Cách hoạt động

- Tiến độ luôn lưu trên máy trước. Khi đã đăng nhập, ứng dụng tải bản trên tài khoản về, gộp hai bản rồi mới gửi lên (`src/lib/sync.ts`, `src/lib/merge.ts`).
- Hai máy cùng học thì gộp, không ghi đè. Riêng những thứ chỉ có một giá trị, như lịch ôn của một từ, lấy lần thay đổi sau cùng theo đồng hồ của máy.
- Đồng bộ chạy khi mở ứng dụng, khi quay lại tab, khi có mạng trở lại và vài giây sau mỗi thay đổi.
- Nhiều người dùng chung một máy thì tiến độ của từng tài khoản được để riêng.
- `NEXT_PUBLIC_SUPABASE_URL=off` tắt hẳn phần tài khoản.
