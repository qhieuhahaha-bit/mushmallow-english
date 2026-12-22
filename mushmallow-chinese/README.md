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
- [ ] Giai đoạn 2: Nhập môn và Dashboard
- [ ] Giai đoạn 3: bài học HSK 1–4, tập viết, bài tập, dữ liệu mẫu
- [ ] Giai đoạn 4: Flashcard SRS và thi thử
- [ ] Giai đoạn 5: kiểm tra tổng thể

## Quy ước

- Nội dung học nằm trong `src/data/`, theo kiểu ở `src/types/content.ts`. Không viết nội dung bài học trong component.
- `id` của bài và từ không được đổi sau khi phát hành, vì tiến độ người học trỏ tới `id`.
- Phần tử chứa chữ Hán có `lang="zh-CN"`; Pinyin có `lang="zh-Latn-pinyin"`.
- Dữ liệu người học chỉ lưu trong trình duyệt, đọc và ghi qua `createPersistentStore` (`src/lib/storage.ts`).
- Số từ mỗi cấp theo HSK 2.0 (tổng 1.200 từ ở HSK 4), khai báo trong `src/data/levels.ts`.
- Giọng đọc lấy từ thiết bị của người học. Máy không có giọng tiếng Trung sẽ thấy hướng dẫn cài thêm.
