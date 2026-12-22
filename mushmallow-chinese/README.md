# Mushmallow Chinese

Web app học tiếng Trung cho người Việt, từ con số 0 đến HSK 4. App độc lập với Mushmallow English ở thư mục cha: có `package.json` riêng, không dùng chung code và không cần backend.

## Chạy

Cần Node.js 20.9 trở lên.

```bash
cd mushmallow-chinese
npm install
npm run dev      # http://localhost:3000
```

| Lệnh            | Việc                          |
| --------------- | ----------------------------- |
| `npm run check` | ESLint, TypeScript, unit test |
| `npm run build` | build bản production          |
| `npm start`     | chạy bản đã build             |

## Tiến độ

- [x] Giai đoạn 1: khung dự án, layout, theme, kiểu dữ liệu
- [x] Giai đoạn 2: Nhập môn và Dashboard
- [x] Giai đoạn 3: bài học HSK 1–4, tập viết, bài tập, dữ liệu mẫu
- [x] Giai đoạn 4: Flashcard SRS và thi thử
- [ ] Giai đoạn 5: kiểm tra tổng thể
- [ ] Sau đó: đồng bộ giữa các thiết bị bằng tài khoản, dùng chung Supabase với Mushmallow English. Không bắt buộc đăng nhập, lưu trên máy trước, gộp tiến độ chứ không ghi đè

## Thêm từ vựng

Xem [docs/THEM-TU-VUNG.md](docs/THEM-TU-VUNG.md).

## Ôn tập và thi thử

- Lịch ôn nằm ở `src/lib/srs.ts` (SM-2 rút gọn, tính theo ngày). Thẻ bấm "Quên" quay lại ngay trong lượt đó.
- Đề thi nằm ở `src/data/exams/hskN.json`, kiểu dữ liệu ở `src/types/exam.ts`. Trong câu điền từ, đáp án đúng phải xuất hiện đúng một lần trong câu. `npm run check` sẽ kiểm tra điều này.
- Đây là đề rút gọn tự soạn, không phải đề HSK chính thức.

## Quy ước

- Nội dung học nằm trong `src/data/`, theo kiểu ở `src/types/content.ts`. Không viết nội dung bài học trong component.
- `id` của bài và từ không được đổi sau khi phát hành, vì tiến độ người học trỏ tới `id`.
- Phần tử chứa chữ Hán có `lang="zh-CN"`; Pinyin có `lang="zh-Latn-pinyin"`.
- Dữ liệu người học chỉ lưu trong trình duyệt, đọc và ghi qua `createPersistentStore` (`src/lib/storage.ts`).
- Số từ mỗi cấp theo HSK 3.0 (tổng 300 / 500 / 1.000 / 2.000 từ ở HSK 1 / 2 / 3 / 4), khai báo trong `src/data/levels.ts`. `id` của từ bắt đầu bằng cấp độ, ví dụ `hsk1-ni-hao`.
- Dữ liệu nét chữ (`public/strokes/`) được `npm run strokes` chép từ gói `hanzi-writer-data` cho mọi chữ có trong `src/data/`. Lệnh này tự chạy trước `dev` và `build`.
- Unit test đối chiếu Pinyin trong dữ liệu với từ điển `pinyin-pro`.
- Giọng đọc lấy từ thiết bị của người học. Máy không có giọng tiếng Trung sẽ thấy hướng dẫn cài thêm.
