# Thêm từ vựng

Bạn chỉ cần điền **nghĩa** và **câu ví dụ**. Pinyin, loại từ, cấp độ đã có sẵn từ đề cương HSK 3.0 (bản tháng 11/2025).

## Các bước

Chạy trong thư mục `mushmallow-chinese`.

1. **Xuất những từ còn thiếu** của một cấp, ví dụ HSK 5. Hiện HSK 1–5 đã đủ từ, nên các bước dưới đây chỉ cần khi đề cương thay đổi hoặc khi mở cấp mới:

   ```bash
   npm run words:todo -- 5
   ```

   File `data-import/hsk5-con-thieu.csv` được tạo, mở bằng Excel hoặc Google Sheets. Chạy lại lệnh này sẽ ghi đè file, nên hãy nạp phần đã điền trước.

2. **Điền các cột** `meaning`, `example_hanzi`, `example_vi`. Sửa cột `unit` nếu muốn xếp từ theo chủ đề. Dòng nào chưa có `meaning` sẽ được bỏ qua, nên bạn có thể điền dần.

3. **Nạp vào app:**

   ```bash
   npm run words:import -- data-import/hsk5-con-thieu.csv
   ```

   Có lỗi thì công cụ báo đúng dòng và **không ghi gì cả**. Sửa rồi chạy lại.

4. **Đặt tên bài mới** trong `src/data/hsk5/101.json`: `title`, `titleZh`, `mark` (một chữ Hán làm biểu tượng), `description`. Thêm `grammar` và `ordering` theo mẫu ở các bài có sẵn.

5. **Kiểm tra:** `npm run check`

## Các cột

| Cột              | Bắt buộc | Ghi chú                                                                                     |
| ---------------- | -------- | ------------------------------------------------------------------------------------------- |
| `level`          | có       | 1 đến 5                                                                                     |
| `unit`           | có       | Số bài, liên tục từ 1. Mỗi bài nên có 8 đến 12 từ, ít nhất 4 từ để làm được bài trắc nghiệm |
| `hanzi`          | có       | Chữ giản thể                                                                                |
| `pinyin`         |          | Để trống thì tự điền                                                                        |
| `han_viet`       |          | Âm Hán Việt, nếu giúp dễ nhớ                                                                |
| `meaning`        | có       | Nghĩa tiếng Việt                                                                            |
| `pos`            |          | Để trống thì tự điền. Nhiều loại thì ngăn bằng dấu gạch đứng: `noun\|verb`                  |
| `example_hanzi`  | có       | Câu ví dụ, nên chứa từ đang học                                                             |
| `example_pinyin` |          | Để trống thì tự tạo. Nên đọc lại, vì máy có thể sai ở tên riêng và chữ nhiều âm             |
| `example_vi`     | có       | Dịch câu ví dụ                                                                              |

`pos` nhận: `noun`, `verb`, `adjective`, `adverb`, `pronoun`, `numeral`, `measure`, `preposition`, `conjunction`, `particle`, `interjection`, `phrase`.

File mẫu: `data-import/mau.csv`.

## Lưu ý

- Nạp lại một từ đã có trong cùng bài sẽ **cập nhật** từ đó và giữ nguyên `id`, nên tiến độ người học không mất.
- Không sửa tay `id`, và không sửa `src/data/hskN/index.ts` (file này tự tạo).
- Câu trắc nghiệm và câu nghe được tự tạo từ danh sách từ. Dữ liệu nét chữ cũng tự chép khi chạy `dev` hoặc `build`.
- Danh sách đề cương lấy từ gói mã nguồn mở `hsk3.1-syllabus`, không phải file của đơn vị tổ chức thi. Đã đối chiếu 2.000 từ HSK 1–4 (chữ, pinyin, cấp) với [đề cương HSK chính thức](https://hsk.cn-bj.ufileos.com/3.0/%E6%96%B0%E7%89%88HSK%E8%80%83%E8%AF%95%E5%A4%A7%E7%BA%B21219.pdf): trùng khớp.
- Từ mở rộng (ngoài đề cương) thì thêm tay vào `extra` trong file JSON của bài, `id` dạng `plus4-ten-pinyin`. `npm run check` sẽ báo nếu trùng từ hoặc sai pinyin.
