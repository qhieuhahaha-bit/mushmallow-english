# Bật đồng bộ giữa các thiết bị

Ứng dụng dùng chung tài khoản, project Supabase và địa chỉ web với Mushmallow English: <https://mushmallow-english.vercel.app/chinese>.

Repo đã có secret `SUPABASE_DB_URL`, nên gộp code vào `main` là bảng lưu tiến độ được tạo tự động (`supabase/migrations/20261224000100_chinese_progress.sql`). Redirect URLs trong Supabase đã có `https://mushmallow-english.vercel.app/**` (`docs/SUPABASE_SETUP.md`, mục 4) nên không phải thêm gì.

Phiên đăng nhập của hai ứng dụng tách riêng: cùng email và mật khẩu, nhưng đăng nhập ở mỗi bên một lần.

## Cách hoạt động

- Tiến độ luôn lưu trên máy trước. Khi đã đăng nhập, ứng dụng tải bản trên tài khoản về, gộp hai bản rồi mới gửi lên (`src/lib/sync.ts`, `src/lib/merge.ts`).
- Hai máy cùng học thì gộp, không ghi đè. Riêng những thứ chỉ có một giá trị, như lịch ôn của một từ, lấy lần thay đổi sau cùng theo đồng hồ của máy.
- Đồng bộ chạy khi mở ứng dụng, khi quay lại tab, khi có mạng trở lại và vài giây sau mỗi thay đổi.
- Nhiều người dùng chung một máy thì tiến độ của từng tài khoản được để riêng.
- `NEXT_PUBLIC_SUPABASE_URL=off` tắt hẳn phần tài khoản.
