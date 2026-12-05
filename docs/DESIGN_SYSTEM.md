# Hệ thống thiết kế Mushmallow English (Pastel Vintage)

Xem trực tiếp tại trang `/design` của ứng dụng.

## Màu

Nền trang: xanh dương pastel (`#eaf2fa`), thẻ nội dung màu trắng; chế độ tối dùng nền xanh đen.

Token định nghĩa trong `src/app/globals.css`, có bộ riêng cho chế độ tối.

| Gam | Dùng cho | Lớp Tailwind |
|---|---|---|
| Butter (vàng) | Điểm nhấn, XP, chuỗi ngày học, "Ghi nhớ" | `bg-butter`, `bg-butter-soft`, `text-butter-ink` |
| Blush (hồng) | Lỗi sai, Writing, thương hiệu | `bg-blush`, `bg-blush-soft`, `text-blush-ink` |
| Sky (xanh dương) | Thông tin, Listening, liên kết | `bg-sky`, `bg-sky-soft`, `text-sky-ink` |
| Sage (xanh lá) | Đúng, hoàn thành, Reading | `bg-sage`, `bg-sage-soft`, `text-sage-ink` |
| Lavender (tím nhạt, dùng ít) | Ngữ pháp, công thức | `bg-lavender`, `bg-lavender-soft`, `text-lavender-ink` |

Quy tắc: chữ trên nền `-soft` dùng màu `-ink` cùng gam; chữ trên nền pastel đậm (`bg-butter`…) dùng màu nâu `#2f2a26`, không dùng chữ trắng. Không dùng gradient.

## Chữ

- Tiêu đề: **Lora** (serif, cảm giác vintage).
- Nội dung: **Be Vietnam Pro** (hiển thị tốt tiếng Việt).
- Phiên âm IPA: lớp `.ipa` (Noto Sans, không ngắt dòng giữa phiên âm).
- Trang bài học: lớp `.prose-lesson` (khoảng 70 ký tự mỗi dòng, giãn dòng 1.75).

## Thành phần

| Nhóm | Thành phần |
|---|---|
| Nền (`components/ui`) | Button, Card, Badge, Input, Tabs, Dialog, Sheet, DropdownMenu, Tooltip, Command, Progress, Skeleton, Separator, Kbd |
| Bài học (`components/content`) | BlockRenderer, Callout, Formula, ExampleCard, MistakeBox, DataTable, VideoEmbed, ReviewStatusBadge / ContentProvenance, RichText |
| Từ vựng (`components/vocab`) | WordCard, WordFamilyTable, SpeakButton |
| Trạng thái (`components/states`) | EmptyState, ErrorState, PageSkeleton, ComingSoon |
| Bảng điều khiển | StatTile (hiện "Chưa có dữ liệu" khi `value={null}`), ProgressRing |
| Khung trang (`components/layout`) | AppShell, AppSidebar (thu gọn được), Topbar, MobileMenu, MobileNav, CommandSearch (Ctrl/Cmd + K), ThemeToggle |

## Khối nội dung bài học

Một bài học là danh sách khối có kiểu (schema trong `src/lib/content/schema.ts`):
`heading`, `paragraph`, `list`, `callout`, `formula`, `example`, `mistake`, `table`, `video`.
Văn bản trong khối hỗ trợ `**đậm**` và `*nghiêng*`, không cho chèn HTML.

## Chế độ tối và thanh bên

Lựa chọn giao diện (Sáng / Tối / Theo thiết bị) và trạng thái thu gọn thanh bên lưu ở `localStorage`,
được áp dụng bằng script chạy trước khi trang hiển thị nên không bị nháy màu.
