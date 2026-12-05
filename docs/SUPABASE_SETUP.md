# Kết nối Supabase (Phase 2)

> Trạng thái 05/12/2026: project `mushmallow-english` đã được tạo; migration, nội dung mẫu và mục URL Configuration đã được cài qua Supabase Management API. Còn lại: biến môi trường trên Vercel (mục 3) và, khi cần, secret `SUPABASE_DB_URL` (mục 2) cho việc tự cập nhật từ GitHub.

Supabase lưu tài khoản, tiến độ học và nội dung. Gói Free đủ dùng cho giai đoạn đầu. Làm 5 bước dưới đây một lần.

## 1. Tạo project

1. Vào <https://supabase.com>, đăng nhập bằng GitHub.
2. **New project**: tên `mushmallow-english`, đặt **Database password** (lưu lại cẩn thận, chỉ bạn biết), Region chọn **Southeast Asia (Singapore)**.
3. Đợi khoảng 2 phút cho project khởi tạo xong.

## 2. Cho GitHub tự cập nhật database

Mỗi khi gộp code vào `main`, workflow `Update Supabase database` tự chạy migration và nạp nội dung trong `content/`.

1. Trong Supabase bấm **Connect** (trên cùng) › tab **Connection string** › chọn **Session pooler**. Sao chép chuỗi `postgresql://postgres.xxxx:[YOUR-PASSWORD]@aws-...pooler.supabase.com:5432/postgres` và thay `[YOUR-PASSWORD]` bằng mật khẩu database ở bước 1.
   (Phải dùng **Session pooler**: máy chủ GitHub không kết nối được tới địa chỉ "Direct connection".)
2. Trên GitHub, mở repo › **Settings** › **Secrets and variables** › **Actions** › **New repository secret**: Name `SUPABASE_DB_URL`, Secret là chuỗi vừa sao chép.
3. Vào tab **Actions** › **Update Supabase database** › **Run workflow** để chạy lần đầu. Khi có dấu tích xanh, database đã đủ bảng, quyền truy cập và dữ liệu mẫu.

## 3. Khai báo cho Vercel

1. Trong Supabase: **Project Settings › API Keys**. Sao chép **Project URL** và **Publishable key** (`sb_publishable_…`). Hai giá trị này được phép công khai; dữ liệu được bảo vệ bằng Row Level Security. **Không** dùng khoá `secret` / `service_role` ở đây.
2. Trên Vercel: project › **Settings › Environment Variables**, thêm cho cả Production và Preview:
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = Publishable key
3. **Deployments** › bản mới nhất › **Redeploy** (biến môi trường chỉ có hiệu lực sau khi build lại).

## 4. Cài đặt đăng nhập trong Supabase

**Authentication › URL Configuration**:

- **Site URL**: `https://mushmallow-english.vercel.app`
- **Redirect URLs**, thêm 3 dòng:
  - `https://mushmallow-english.vercel.app/**`
  - `https://mushmallow-english-*-mushmallow.vercel.app/**` (các bản xem trước)
  - `http://localhost:3000/**`

**Authentication › Sign In / Providers › Email**: giữ **Confirm email** đang bật.

Khi đã nối dịch vụ gửi thư riêng (mục 5; gói Free không cho sửa mẫu thư khi dùng dịch vụ mặc định): **Authentication › Emails › Templates**, ở mẫu *Confirm signup* đổi liên kết thành
`{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/onboarding`
và ở mẫu *Reset password* thành `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`.
Nhờ vậy liên kết mở được cả khi đăng ký trên máy tính nhưng mở thư trên điện thoại.

## 5. Lưu ý về email

Dịch vụ email mặc định của Supabase chỉ gửi được tới email của thành viên trong project và giới hạn vài thư mỗi giờ. Đủ để bạn tự thử, nhưng trước khi mời học sinh đăng ký cần nối một dịch vụ gửi thư riêng (ví dụ Resend, gói miễn phí 3.000 thư/tháng) ở **Authentication › Emails › SMTP Settings**. Việc này làm sau, khi sắp mở cho người dùng thật.

## Phân quyền biên tập viên

Tài khoản mới đều là `student`. Để một tài khoản được sửa nội dung trong database, chạy trong **SQL Editor** của Supabase:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'email-cua-ban@example.com');
```
