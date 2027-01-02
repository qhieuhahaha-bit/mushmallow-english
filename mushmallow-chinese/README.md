# Mushmallow Chinese

Web app học tiếng Trung cho người Việt, từ con số 0 đến HSK 9. App độc lập với Mushmallow English ở thư mục cha: có `package.json` riêng, không dùng chung code.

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

Cần chạy `npm run build` trước `npm start`. Cổng 3000 đang bận thì thêm `-- -p 3001`. Muốn thử trên điện thoại cùng Wi-Fi, mở địa chỉ "Network" mà lệnh in ra.

### Khi có trục trặc

| Hiện tượng              | Cách xử lý                                                                                                           |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Không nghe được tiếng   | Thêm giọng đọc tiếng Trung (Trung Quốc) trong cài đặt ngôn ngữ của máy rồi tải lại trang. Nên dùng Chrome hoặc Edge. |
| Không hiện nét chữ      | Chạy `npm run strokes`.                                                                                              |
| Muốn học lại từ đầu     | Xóa dữ liệu trang web trong trình duyệt. Đã đăng nhập thì tiến độ sẽ được tải về lại từ tài khoản.                   |
| Đổi máy thì mất tiến độ | Tiến độ chỉ nằm trên từng máy cho tới khi bật đồng bộ và đăng nhập.                                                  |

### Đưa lên mạng

Ứng dụng nằm chung trang với Mushmallow English, ở <https://mushmallow-english.vercel.app/chinese>. Mỗi lần trang chính build, `scripts/build-chinese.sh` ở thư mục gốc xuất ứng dụng này thành trang tĩnh vào `public/chinese`. Gộp code vào `main` là cả hai cùng lên, không cần project Vercel riêng.

Code tự ghép đường dẫn (ngoài `Link` của Next.js) phải thêm `NEXT_PUBLIC_BASE_PATH` ở đầu.

### Trên điện thoại và khi mất mạng

- App này không cài riêng: người học cài Mushmallow English rồi mở tiếng Trung từ menu.
- `public/sw.js` lưu các trang đã mở, dùng khi mất mạng. Nó chỉ chạy khi app nằm ở `/chinese`; `next.config.ts` ở thư mục gốc gửi kèm header `Service-Worker-Allowed`.

## Tiến độ

- [x] Giai đoạn 1: khung dự án, layout, theme, kiểu dữ liệu
- [x] Giai đoạn 2: Nhập môn và Dashboard
- [x] Giai đoạn 3: bài học HSK 1–4, tập viết, bài tập, dữ liệu mẫu
- [x] Giai đoạn 4: Flashcard SRS và thi thử
- [x] Nội dung HSK 1 (300/300 từ, 26 bài), HSK 2 (200/200 từ, 18 bài) và HSK 3 (500/500 từ, 41 bài)
- [x] Nội dung HSK 4 (74 bài, đủ 1000 từ)
- [x] Nội dung HSK 5 (đủ 1.600 từ, 100 bài)
- [x] Nội dung HSK 6 (đủ 1.800 từ, 96 bài)
- [x] Nội dung HSK 7–9: đủ 5.600/5.600 từ, 311 bài (trong mã nguồn là cấp 7)
- [x] 4.683 từ mở rộng theo chủ đề từng bài, cùng trái nghĩa, gần nghĩa, lượng từ và từ cùng chữ
- [x] 4 trò chơi, nhiệm vụ hằng ngày, điểm và huy hiệu
- [x] Cây nấm đồng hành lớn theo tổng số ngày đã học (`src/lib/mushroom.ts`, lời nói ở `src/data/mushroom.json`)
- [x] Truyện dài kỳ 386 chương đi cùng HSK 1–9
- [x] Tra từ (`src/lib/dictionary.ts`): tìm bằng chữ Hán, pinyin, tiếng Việt hoặc Hán Việt trong mọi từ của app
- [x] Sổ câu sai: câu làm sai ở bài học, cẩm nang và thi thử, làm đúng lại thì tự rời sổ (`src/data/questions.ts`)
- [x] Kiểm tra đầu vào: tối đa 32 câu, gợi ý cấp nên bắt đầu (`src/lib/placement.ts`)
- [x] Cẩm nang 24 chủ đề: mẹo Hán Việt, lỗi hay mắc, từ dễ nhầm, lượng từ, ngữ pháp, 100 câu luyện ngữ pháp theo cấp, mẫu câu, 32 hội thoại tình huống có chế độ nhập vai, 48 câu luyện nghe, 20 bài luyện đọc theo cấp, thành ngữ, văn hóa, khẩu ngữ
- [x] Đồng bộ giữa các thiết bị bằng tài khoản dùng chung với Mushmallow English. Cách bật: `docs/DONG-BO.md`
- [x] Giai đoạn 5: kiểm tra tổng thể

## Thêm từ vựng

Xem [docs/THEM-TU-VUNG.md](docs/THEM-TU-VUNG.md).

## Ôn tập và thi thử

- Lịch ôn nằm ở `src/lib/srs.ts` (SM-2 rút gọn, tính theo ngày). Thẻ bấm "Quên" quay lại ngay trong lượt đó.
- Mỗi cấp có hai đề: `src/data/exams/hskN.json` và `hskN-2.json`, kiểu dữ liệu ở `src/types/exam.ts`. Số câu, dạng câu và số phút từng phần theo tài liệu [cấu trúc HSK mới cấp 1–6](https://confucio.unimc.it/it/certificazioni/HSK16.pdf) của đơn vị tổ chức thi, áp dụng từ 2026, và khớp với đề mẫu HSK 3.0 cấp 1–4 và câu mẫu HSK 5–6 do đơn vị này công bố.
- Mỗi đề HSK 7–9 (`hsk7.json`, `hsk7-2.json`) có 98 câu, 5 phần: nghe, đọc, viết, dịch, nói. Số câu, dạng câu và số phút theo [đề mẫu chính thức](https://www.chinesetest.cn/userfiles/file/HSK/level7-9/HSK7-9.pdf). Khác đề thật ở chỗ phần dịch lấy tiếng Việt làm ngôn ngữ nguồn.
- Câu trả lời ngắn (`maxChars`) được chấm đúng khi trùng đáp án hoặc một cách viết trong `accept`; cách viết khác do người học tự chấm. Bài nói được ghi âm trong bộ nhớ trình duyệt, không lưu và không gửi đi đâu.
- Câu hỏi được soạn riêng cho ứng dụng, không phải đề HSK chính thức. Số lần phát phần nghe và mốc 60% là lựa chọn của ứng dụng, tài liệu trên không nêu.
- `{}` là chỗ trống. Pinyin chỉ in ở HSK 1–2. Câu viết tự do (`answer: null`) do người học tự chấm theo bài mẫu.
- Hình minh họa nằm trong `src/data/exams/icons.json`, lấy từ Fluent Emoji (giấy phép MIT, xem `public/fluent-emoji-license.txt`).

## Trò chơi và nhiệm vụ

- Danh sách trò chơi ở `src/data/games.ts`, luật và cách ra câu hỏi ở `src/lib/games.ts`. Chữ dùng cho trò Ghép chữ và mẹo nhớ ở `src/data/compounds.json`.
- Nhiệm vụ, điểm và huy hiệu ở `src/lib/goals.ts`. Tất cả tính ra từ số đếm mỗi ngày (`daily`) trong tiến độ, không lưu riêng.
- Khi đồng bộ, mỗi ngày lấy số lớn hơn giữa hai máy, không cộng dồn, để không bị tính hai lần.

## Cẩm nang

- Mỗi chủ đề là một file trong `src/data/handbook/`, thứ tự hiện ở `index.ts`, kiểu dữ liệu ở `src/types/handbook.ts`. Phần này để tra cứu nên không tính vào tiến độ.

## Truyện

- Mỗi cấp một phần, mỗi bài một chương (HSK 7–9: khoảng mười bài một chương, ghi số của bài cuối), ở `src/data/stories/hskN.json`; nhân vật và tên riêng ở `cast.json`. Mỗi câu là danh sách `[chữ, pinyin]`, dấu câu để riêng. Nghĩa lấy từ kho từ vựng; nghĩa khác theo ngữ cảnh thì ghi thêm phần tử thứ ba, hoặc ở `glossary` cho cả phần. Từ nào không có nghĩa thì build sẽ báo lỗi.

## Quy ước

- Nội dung học nằm trong `src/data/`, theo kiểu ở `src/types/content.ts`. Không viết nội dung bài học trong component.
- `id` của bài và từ không được đổi sau khi phát hành, vì tiến độ người học trỏ tới `id`.
- Phần tử chứa chữ Hán có `lang="zh-CN"`; Pinyin có `lang="zh-Latn-pinyin"`.
- Từ mở rộng nằm trong `extra` của từng bài, `id` bắt đầu bằng `plus`, không tính vào tiến độ HSK. Một số từ mở rộng ở HSK 1–5 gặp lại ở HSK 5–6 với `id` khác; cả hai đều giữ, vì tiến độ trỏ tới `id`. Trái nghĩa, gần nghĩa, lượng từ nằm trong `src/data/relations.json`; từ cùng chữ và câu ví dụ thêm được tự tìm trong `src/data/word-notes.ts`.
- Dữ liệu người học lưu trong trình duyệt trước, có tài khoản thì được đồng bộ; đọc và ghi qua `createPersistentStore` (`src/lib/storage.ts`).
- Số từ mỗi cấp theo HSK 3.0 (tổng 300 / 500 / 1.000 / 2.000 / 3.600 / 5.400 từ ở HSK 1 / 2 / 3 / 4 / 5 / 6), khai báo trong `src/data/levels.ts`. `id` của từ bắt đầu bằng cấp độ, ví dụ `hsk1-ni-hao`.
- Dữ liệu nét chữ (`public/strokes/`) được `npm run strokes` chép từ gói `hanzi-writer-data` cho mọi chữ có trong `src/data/`. Lệnh này tự chạy trước `dev` và `build`.
- Unit test đối chiếu Pinyin trong dữ liệu với từ điển `pinyin-pro`.
- Giọng đọc lấy từ thiết bị của người học. Máy không có giọng tiếng Trung sẽ thấy hướng dẫn cài thêm.
