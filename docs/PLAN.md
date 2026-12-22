# MUSHMALLOW ENGLISH — Kế hoạch tổng thể (bản đề xuất v1)

> **22/12/2026:** chủ dự án chọn tách phần IELTS thành web riêng, *Mushmallow IELTS*. Mã trên nhánh này đã bỏ English Foundation, đổi nền kem và không dùng cơ sở dữ liệu của Mushmallow English. Các mục về Foundation bên dưới chỉ còn giá trị lịch sử.
>
> Trạng thái: **Đã duyệt hướng đi (v2)**. Chờ kho GitHub để bắt đầu Phase 1.
> v2: đổi tên thành Mushmallow English, đổi tên 4 cấp IELTS, chiến lược AI "miễn phí / rất rẻ trước, nâng cấp sau", chốt các quyết định ở mục 11.
> Ngày lập: 05/12/2026.
> Tài liệu này trả lời 9 việc cần làm trước khi code (mục 8 trong yêu cầu): phân tích yêu cầu, kiến trúc, sitemap và user flow, database schema, API và dịch vụ ngoài, cấu trúc thư mục, kế hoạch theo phase, phần chạy offline / phần cần API, chi phí và giới hạn kỹ thuật.

---

## 0. Tóm tắt nhanh

| Hạng mục | Đề xuất |
|---|---|
| Frontend | Next.js 16 (App Router, Cache Components), TypeScript strict, Tailwind CSS v4, shadcn/ui (viết tay theo mẫu shadcn trên Radix UI), lucide-react |
| Backend | Next.js Route Handlers và Server Actions, chạy trên Vercel |
| Cơ sở dữ liệu | Supabase: PostgreSQL, Auth, Storage, Row Level Security |
| Nội dung học | Viết bằng file JSON/MDX có schema (Zod) trong thư mục `content/`, kiểm tra hợp lệ rồi nạp vào DB bằng script. Sau đó có trang Admin để sửa và duyệt. **Không viết nội dung trong component.** |
| AI chữa bài | Lớp `lib/ai` có thể đổi nhà cung cấp bằng biến môi trường. Giai đoạn đầu dùng mô hình miễn phí hoặc rất rẻ (xem mục 5.1), sau nâng cấp lên `claude-sonnet-5-5` hoặc `claude-opus-5-5` mà không sửa code giao diện |
| Âm thanh Listening | Tạo trước bằng TTS (giọng neural, nhiều người nói), lưu trong Supabase Storage, có transcript gắn mốc thời gian |
| Speaking | Ghi âm bằng MediaRecorder, chuyển thành văn bản bằng STT trên server, AI nhận xét dựa trên transcript. Pronunciation chỉ được chấm khi có phân tích từ audio thật (Azure Pronunciation Assessment) và có ghi chú rõ |
| Ôn từ vựng | Thuật toán FSRS (thư viện `ts-fsrs`) cho flashcard và spaced repetition |
| Tìm kiếm | PostgreSQL full-text search + `pg_trgm` + `unaccent`, tìm được cả tiếng Anh và tiếng Việt, có dấu hoặc không dấu |
| PWA | Serwist (service worker), cache bài đã xem, đồng bộ tiến độ khi có mạng trở lại |
| Kiểm thử | Vitest (logic chấm điểm, quy đổi band, SRS), Playwright (luồng người dùng chính) |

Các quyết định đã chốt nằm ở **mục 11**.

---

## 1. Phân tích yêu cầu

### 1.1 Hai hệ thống chính

1. **English Foundation**: tiếng Anh phổ thông lớp 6–12, theo Chương trình GDPT 2018, bám chủ đề và phạm vi ngữ pháp của Global Success và i-Learn Smart World.
2. **IELTS Academy**: 4 cấp độ từ mất gốc đến 8.5+.

Hai module dùng chung: **Test Center**, **Learning Games**, **Personal Dashboard**, **Mistake Notebook**, **Vocabulary Notebook / SRS**, **tìm kiếm toàn hệ thống**.

### 1.2 Tên 4 cấp độ IELTS

| # | Band | Tên | Mục tiêu chính |
|---|---|---|---|
| 1 | 0 – 4.5 | **Beginner** | IPA, ngữ pháp nền, ~1.500 từ thông dụng, làm quen định dạng đề |
| 2 | 4.5 – 6.0 | **Intermediate** | Câu phức, paraphrase cơ bản, dạng câu hỏi chính, viết đủ bố cục |
| 3 | 6.0 – 7.5 | **Upper-Intermediate** | Collocation học thuật, lập luận chặt, đa dạng cấu trúc, xử lý bẫy |
| 4 | 7.5 – 8.5+ | **Advanced** | Độ chính xác cao, từ vựng ít gặp dùng tự nhiên, phân tích tinh tế |

Cả bốn cấp đều có phần IPA (chủ dự án yêu cầu mở thêm cho Advanced và Upper-Intermediate).

### 1.3 Thực tế về khối lượng nội dung (cần nói rõ)

Ước tính sơ bộ khi hoàn thiện:

| Loại nội dung | Ước tính |
|---|---|
| Từ vựng Foundation (7 lớp × 10–12 unit × 20–30 từ) | 1.700 – 2.500 mục |
| Collocation và phrasal verb Foundation | 800 – 1.200 mục |
| Bài ngữ pháp Foundation | 70 – 90 bài |
| Từ vựng IELTS (45 chủ đề × khoảng 40 mục ở 3 nhóm) | 1.800 – 2.500 mục |
| Bài ngữ pháp IELTS | 45 – 60 bài |
| Đề kiểm tra Foundation (7 lớp × 5 đề) | 35 đề, mỗi đề 40–50 câu |
| Bài Listening / Reading IELTS | mỗi cấp tối thiểu 8–12 bài luyện và 2–3 đề đầy đủ |
| Đề Writing và Speaking | 150 – 250 đề có phân loại |

Đây là khối lượng của một nhóm biên soạn làm việc nhiều tháng. Cách làm đề xuất:

- Tôi (Claude) **soạn nháp toàn bộ nội dung** theo từng phase, ở định dạng dữ liệu có cấu trúc, kèm nguồn tham khảo.
- Mỗi mục có trường `review_status`: `ai_draft` → `in_review` → `approved` (hoặc `rejected`). Giao diện hiển thị nhãn **"Bản nháp AI, chưa kiểm duyệt"** cho nội dung chưa được duyệt. Như vậy đáp ứng yêu cầu "không trình bày dữ liệu chưa kiểm chứng như kiến thức đã kiểm chứng".
- Có trang Admin để giáo viên duyệt, sửa, đánh dấu lỗi.
- Mỗi phase giao **một bộ nội dung mẫu đầy đủ và chất lượng** (ví dụ: trọn vẹn lớp 6 và cấp Beginner), sau đó mở rộng dần theo cùng khuôn. Cách này tốt hơn tạo thật nhiều nội dung mỏng.

### 1.4 Bản quyền và nguồn

- **SGK Global Success, i-Learn Smart World**: chỉ tham khảo *danh sách chủ đề và phạm vi ngữ pháp* (là thông tin chương trình). Không chép bài đọc, hội thoại, bài tập trong sách. Mọi ví dụ và bài tập đều viết mới.
- **Cambridge IELTS, các bộ "Vol", đề thi thật**: chỉ tham khảo *định dạng, dạng câu hỏi, độ khó, phân bố chủ đề*. Không sao chép đề. Mọi bài nghe, bài đọc, đề viết, đề nói đều viết mới.
- **Video IPA trên YouTube**: nhúng bằng iframe chính thức của YouTube (được phép với video cho nhúng), ghi rõ kênh và đường dẫn gốc. Tôi sẽ kiểm tra từng video còn hoạt động trước khi đưa vào. Kênh dự kiến: BBC Learning English (loạt *The Sounds of English*), Cambridge English, English with Lucy, Rachel's English (giọng Mỹ). Nếu video không nhúng được thì hiển thị đường link để người học tự mở.
- **Phiên âm IPA**: theo chuẩn Anh-Anh (kiểu Cambridge / Oxford Learner's), có thêm Anh-Mỹ khi khác biệt đáng kể. Phiên âm do tôi soạn, sẽ có bước kiểm tra lại đối chiếu từ điển trước khi `approved`.
- **Bảng quy đổi điểm thô sang band** Listening / Academic Reading: dùng bảng quy đổi được công bố rộng rãi (ví dụ 30/40 ≈ 7.0 ở Listening). Ghi chú rõ đây là **ước lượng**, vì bảng thật thay đổi theo từng đề. Bài luyện ngắn (không đủ 40 câu) chỉ hiển thị phần trăm đúng và "band ước lượng", không khẳng định.
- **Cấu trúc đề kiểm tra Hà Nội**: tôi đã tìm kiếm nhưng chưa thấy văn bản công khai của Sở GD&ĐT Hà Nội quy định riêng cấu trúc đề giữa kì / cuối kì môn tiếng Anh. Thông tin chắc chắn tìm được: đề tuyển sinh lớp 10 Hà Nội 2025 gồm 40 câu trắc nghiệm, 60 phút. Vì vậy đề xuất ở mục 1.6.

### 1.5 Nội dung từng khối lớp (Foundation)

Mỗi lớp có 10 mục: IPA & Pronunciation, Grammar, Vocabulary, Collocations, Phrasal Verbs, Word Families, Word Stress & Pronunciation Rules, Exercises, Tests, Review Games.

**Chủ đề unit theo Global Success** (sẽ đối chiếu lại mục lục SGK trước khi soạn ở Phase 3):

| Lớp | Chủ đề unit |
|---|---|
| 6 | My New School · My House · My Friends · My Neighbourhood · Natural Wonders of Viet Nam · Our Tet Holiday · Television · Sports and Games · Cities of the World · Our Houses in the Future · Our Greener World · Robots |
| 7 | Hobbies · Healthy Living · Community Service · Music and Arts · Food and Drink · A Visit to a School · Traffic · Films · Festivals around the World · Energy Sources · Travelling in the Future · English-speaking Countries |
| 8 | Leisure Time · Life in the Countryside · Teenagers · Ethnic Groups of Viet Nam · Our Customs and Traditions · Lifestyles · Environmental Protection · Shopping · Natural Disasters · Communication in the Future · Science and Technology · Life on Other Planets |
| 9 | Local Community · City Life · Healthy Living for Teens · Remembering the Past · Our Experiences · Vietnamese Lifestyle: Then and Now · Natural Wonders of the World · Tourism · World Englishes · Planet Earth · Electronic Devices · Career Choices |
| 10 | Family Life · Humans and the Environment · Music · For a Better Community · Inventions · Gender Equality · Viet Nam and International Organisations · New Ways to Learn · Protecting the Environment · Ecotourism |
| 11 | A Long and Healthy Life · The Generation Gap · Cities of the Future · ASEAN and Viet Nam · Global Warming · Preserving Our Heritage · Education Options for School-leavers · Becoming Independent · Social Issues · The Ecosystem |
| 12 | Life Stories We Admire · A Multicultural World · Green Living · Urbanisation · The World of Work · Artificial Intelligence · The Mass Media · Wildlife Conservation · Career Paths · Lifelong Learning |

**Chủ đề bổ sung đề xuất** (gắn với chủ đề i-Learn Smart World và nhu cầu thi): Daily Routines, Clothes & Appearance, Feelings & Personality (lớp 6–7); Money & Shopping Habits, Online Safety (lớp 8–9); Social Media, Volunteering, Health & Fitness, Higher Education Abroad (lớp 10–12). Mỗi lớp thêm 2–3 chủ đề.

**Phạm vi ngữ pháp dự kiến** (sắp xếp theo trình tự chương trình, sẽ chốt theo danh mục ngữ pháp từng unit):

| Lớp | Trọng tâm |
|---|---|
| 6 | Hiện tại đơn và tiếp diễn · There is/are · Giới từ chỉ nơi chốn · Sở hữu cách, tính từ và đại từ sở hữu · Danh từ đếm được / không đếm được, a/an/some/any · So sánh hơn và nhất · should/shouldn't · Câu mệnh lệnh · Quá khứ đơn · will, might · Câu điều kiện loại 1 · Liên từ and/but/so/because |
| 7 | Động từ chỉ sở thích + V-ing · Câu đơn và câu ghép · Quá khứ đơn (củng cố) · Từ để hỏi · some, a lot of, lots of · Giới từ chỉ thời gian · like / different from / as…as · although / though / despite / in spite of · used to · Hiện tại tiếp diễn chỉ tương lai · Đại từ sở hữu · Mạo từ |
| 8 | Câu ghép với trạng từ liên kết (however, therefore, otherwise) · So sánh trạng từ · Câu đơn, ghép, phức · Mệnh đề trạng ngữ chỉ thời gian · Quá khứ tiếp diễn · Hiện tại đơn chỉ tương lai (lịch trình) · Câu tường thuật (câu hỏi Yes/No, Wh-) · Câu điều kiện loại 1 và 2 (giới thiệu) · Danh từ đếm được / không đếm được (mở rộng) |
| 9 | Câu phức · Từ để hỏi + to V · Phrasal verbs · wish ở hiện tại · Quá khứ hoàn thành · Câu điều kiện loại 2 · Câu tường thuật · Mệnh đề quan hệ xác định và không xác định · suggest + V-ing / that-clause · Bị động · Ôn tập luyện thi vào 10 |
| 10 | Ôn thì (hiện tại, quá khứ, tương lai) · will và be going to · Bị động · Câu ghép, câu phức · Danh động từ và động từ nguyên mẫu · Mệnh đề quan hệ · So sánh · Quá khứ đơn và hiện tại hoàn thành |
| 11 | Hiện tại hoàn thành tiếp diễn · Động từ nối · Câu chẻ (It is/was… that) · Danh động từ hoàn thành, phân từ hoàn thành · to V sau tính từ và danh từ · Mệnh đề phân từ · Tường thuật với V-ing / to V · Động từ khuyết thiếu (must, have to, should, ought to) · So sánh kép · Rút gọn mệnh đề quan hệ |
| 12 | Ôn tập và nâng cao thì · Mạo từ · Mệnh đề quan hệ có giới từ · Mệnh đề trạng ngữ · Bị động nâng cao · Tường thuật nâng cao · Câu điều kiện hỗn hợp · Đảo ngữ · Mệnh đề danh từ · Hòa hợp chủ ngữ và động từ · Tính từ ghép · Ôn luyện thi tốt nghiệp THPT |

**Mỗi bài ngữ pháp** có đúng các khối: Định nghĩa → Cách dùng → Công thức (khẳng định / phủ định / nghi vấn) → Sơ đồ hoặc bảng trực quan → Trường hợp đặc biệt → Lỗi sai thường gặp (sai và sửa) → Ví dụ (EN + VI + phân tích, ví dụ khó được phân tích từng thành phần) → Bài tập thực hành có đáp án và giải thích.

**Mỗi mục từ vựng** có: từ, IPA (UK / US), loại từ, nghĩa tiếng Việt, cách dùng, collocation đi kèm, ví dụ EN–VI, word family (nếu có), lỗi thường gặp. Có nút nghe phát âm (TTS của trình duyệt, chạy offline được, chất lượng tùy máy; có thể nâng cấp thành audio chuẩn sau).

**Word Families**: là một mục riêng song song với ngữ pháp và từ vựng, như anh/chị gợi ý. Mỗi họ từ hiển thị dạng bảng: noun / verb / adjective / adverb, kèm IPA, nghĩa và một ví dụ cho từng dạng. Có bài tập "word form" (dạng rất hay gặp trong đề Hà Nội).

**Word Stress & Pronunciation Rules**: quy tắc trọng âm 2 âm tiết, 3+ âm tiết, theo hậu tố (-tion, -ic, -ee, -eer…), từ ghép; quy tắc phát âm -s/-es, -ed; âm câm. Bài tập "chọn từ có trọng âm / phát âm khác".

### 1.6 Cấu trúc đề kiểm tra Foundation (đề xuất)

Vì không có văn bản chính thức công khai cho đề giữa kì / cuối kì, đề xuất dùng **khung ma trận có thể cấu hình** (lưu trong DB, không viết cứng), bám sát dạng câu hỏi quen thuộc ở các trường Hà Nội và hai kỳ thi đích:

- **Lớp 6–9**: bám định dạng đề tuyển sinh lớp 10 Hà Nội (40 câu trắc nghiệm, 60 phút) và bổ sung phần tự luận ngắn mà nhiều trường vẫn dùng ở kiểm tra định kì: phát âm và trọng âm, từ vựng và ngữ pháp, biển báo / thông báo, sắp xếp câu thành đoạn hoặc hội thoại, điền từ vào đoạn văn, đọc hiểu, viết lại câu nghĩa tương đương, word form.
- **Lớp 10–12**: bám định dạng đề thi tốt nghiệp THPT từ năm 2025 (toàn trắc nghiệm, đọc điền và đọc hiểu là trọng tâm, có dạng sắp xếp câu và điền câu vào đoạn) và bổ sung phần viết ngắn cho đề kiểm tra định kì.
- **Thời gian**: giữa kì 45–60 phút, cuối kì 60 phút, tổng quát 90 phút.
- **Phân bổ mức độ**: Nhận biết / Thông hiểu / Vận dụng / Vận dụng cao, có thể chỉnh theo từng đề.
- **Phạm vi**: giữa kì 1 ≈ unit 1–3, cuối kì 1 ≈ unit 1–6, giữa kì 2 ≈ unit 7–9, cuối kì 2 ≈ unit 7–12 (lớp 10–12: theo số unit tương ứng).
- **Đề tổng quát**: tôi tự thiết kế, phủ toàn bộ kiến thức của lớp. Mỗi câu được gắn tag kỹ năng (ví dụ `grammar.relative-clause`, `pron.stress-3syl`). Sau khi nộp bài, hệ thống vẽ **bản đồ điểm mạnh / điểm yếu** theo tag và gợi ý bài cần ôn lại.

Trước khi soạn đề ở Phase 5, tôi sẽ xác minh lại đề minh họa tuyển sinh 10 Hà Nội và đề minh họa tốt nghiệp THPT mới nhất để chốt số câu theo từng dạng.

### 1.7 IELTS: các phần chính

- **Vocabulary**: 45 chủ đề (danh sách ở dưới), mỗi chủ đề có 3 nhóm Vocabulary / Collocations / Phrasal Verbs; mỗi mục có IPA, loại từ, nghĩa, cách dùng, ví dụ và bản dịch, đồng nghĩa, gần nghĩa, trái nghĩa, lỗi thường gặp. Một ngân hàng từ chung, mỗi mục gắn với cấp độ phù hợp nên cùng chủ đề "Environment" sẽ hiển thị khác nhau ở Beginner và Advanced.
- **Grammar**: chương trình từ cơ bản đến nâng cao, có bài kiểm tra cuối mỗi bài.
- **Listening**: Section 1–4, nhiều dạng câu (form/note/table completion, MCQ, matching, map/plan labelling, sentence completion). Có audio, chỉnh tốc độ 0.75×–1.25×, chế độ thi (nghe 1 lần) và chế độ luyện (nghe lại, xem transcript theo câu), giải thích từng câu kèm **mốc thời gian** trong transcript, phân tích bẫy (distractor, sửa lại thông tin, đồng nghĩa), tổng hợp từ vựng.
- **Reading**: Passage 1–3, đồng hồ đếm ngược, các dạng TFNG, YNNG, Matching Headings, Matching Information, Summary/Sentence completion, MCQ, Short answer. Giải thích đáp án **có tô sáng câu bằng chứng trong bài**, kèm tổng hợp từ mới và cấu trúc ngữ pháp trong bài.
- **Writing**: Task 1 Academic (line, bar, pie, table, mixed, process, map) và Task 2 (opinion, discussion, advantages–disadvantages, problem–solution, two-part question). Hướng dẫn phân tích đề, lập dàn ý, phát triển ý, Vocabulary Bank, Collocation Bank, bài mẫu theo nhiều band có chú thích. AI chấm theo 4 tiêu chí.
- **Speaking**: Part 1, 2, 3; cấu trúc trả lời, từ vựng, idiom phù hợp (kèm cảnh báo dùng idiom sai ngữ cảnh), bài mẫu phân tích. Ghi âm, chuyển giọng nói thành văn bản, AI nhận xét.

**45 chủ đề từ vựng IELTS** (từ quen thuộc đến học thuật):

1. *Gần gũi (Beginner – Intermediate)*: Family & Relationships · Home & Accommodation · Hometown · Daily Routine · Food & Cooking · Shopping · Clothes & Fashion · Hobbies & Free Time · Sports & Fitness · Weather & Seasons · Travel & Holidays · Transport · Work & Jobs · Study & School · Friends & Personality · Festivals & Celebrations
2. *Phổ biến trong đề (Intermediate – Upper-Intermediate)*: Education · Health & Medicine · Technology · The Internet & Social Media · Environment · Climate Change · Animals & Wildlife · Cities & Urbanisation · Tourism · Media & Advertising · Arts & Culture · Music & Film · Books & Reading · Employment & Workplace · Money & Consumerism · Housing & Architecture · Language & Communication
3. *Học thuật (Upper-Intermediate – Advanced)*: Economy & Business · Globalisation · Government & Politics · Crime & Law · Science & Research · Space Exploration · Psychology & Behaviour · History & Heritage · Energy · Agriculture & Food Security · Ageing Population & Demography · Gender & Equality

Có thể mở rộng thêm (Artificial Intelligence, Ethics, Migration, Water Resources…) mà không phải sửa code.

**Ngữ pháp IELTS theo cấp** (tóm tắt): Beginner: các thì cơ bản, câu hỏi, so sánh, danh từ và mạo từ, giới từ, câu đơn và câu ghép. Intermediate: hoàn thành và hoàn thành tiếp diễn, bị động, mệnh đề quan hệ, câu điều kiện 0–3, động từ khuyết thiếu, gerund/infinitive, câu phức. Upper-Intermediate: rút gọn mệnh đề, mệnh đề phân từ, danh từ hóa, câu điều kiện hỗn hợp, hedging, ngữ pháp mô tả biểu đồ, liên từ nâng cao. Advanced: đảo ngữ, câu chẻ, cấu trúc nhấn mạnh, giả định (subjunctive), ellipsis và substitution, phong cách học thuật, sửa lỗi tinh vi.

---

## 2. Kiến trúc hệ thống

```
┌──────────────────────────── Trình duyệt / PWA ────────────────────────────┐
│ Next.js (React Server Components + client components)                      │
│ Service worker (Serwist): cache bài đã xem, flashcard, audio đã tải        │
│ IndexedDB: hàng đợi tiến độ khi offline, bản nháp Writing                  │
│ Web Speech: đọc từ vựng (TTS trình duyệt) · MediaRecorder: ghi âm Speaking  │
└───────────────┬───────────────────────────────────────────────────────────┘
                │ HTTPS
┌───────────────▼──────────── Next.js server (Vercel) ───────────────────────┐
│ Server Components: đọc nội dung công khai từ DB (cache ISR)                │
│ Server Actions / Route Handlers:                                            │
│   • chấm bài khách quan (đáp án chỉ ở server, không gửi về trước khi nộp)  │
│   • /api/ai/writing-feedback  → Claude API                                  │
│   • /api/ai/speaking-feedback → STT → Claude API (+ Pronunciation Assessment)│
│   • /api/ai/explain           → giải thích kiến thức                        │
│   • giới hạn lượt dùng AI theo người dùng / ngày                             │
│ Biến môi trường bí mật chỉ ở server: ANTHROPIC_API_KEY, AZURE_SPEECH_KEY,  │
│   SUPABASE_SERVICE_ROLE_KEY                                                 │
└───────┬─────────────────────┬─────────────────────────┬────────────────────┘
        │                     │                         │
┌───────▼────────┐   ┌────────▼─────────┐     ┌─────────▼──────────┐
│ Supabase        │   │ Anthropic        │     │ Azure AI Speech    │
│ Postgres + RLS  │   │ Claude API       │     │ (TTS tạo audio,    │
│ Auth            │   │                  │     │  STT, Pronunciation│
│ Storage (audio, │   └──────────────────┘     │  Assessment)       │
│  ảnh biểu đồ,   │                            └────────────────────┘
│  bản ghi âm)    │
└─────────────────┘

Quy trình nội dung (tách khỏi giao diện):
content/*.json (Zod schema) → npm run content:validate → npm run content:seed → Postgres
                                         ↑
                              Trang Admin: sửa, duyệt, đổi trạng thái kiểm duyệt
Audio Listening: script → TTS (nhiều giọng) → Storage + transcript có mốc thời gian
```

Nguyên tắc chính:

- **Nội dung là dữ liệu**: giao diện chỉ render các "block" có kiểu (paragraph, formula, table, diagram, example, common_mistake, video, exercise…). Thêm bài mới chỉ cần thêm dữ liệu.
- **Đáp án không lộ**: bảng `answer_keys` không cho client đọc trực tiếp (RLS). Chấm điểm diễn ra ở server, sau khi nộp mới trả về đáp án và giải thích.
- **Bảo mật**: RLS trên mọi bảng dữ liệu người dùng (`user_id = auth.uid()`), vai trò `student` / `editor` / `admin`, kiểm tra dữ liệu đầu vào bằng Zod ở cả client và server, giới hạn tần suất gọi AI.
- **Người dùng chưa đăng nhập**: xem được bài học và làm bài tập; tiến độ lưu tạm trên máy và được gộp vào tài khoản khi đăng nhập. AI chữa bài yêu cầu đăng nhập (để kiểm soát chi phí).

---

## 3. Sitemap và user flow

### 3.1 Sitemap

```
/                               Trang giới thiệu (chưa đăng nhập) hoặc chuyển tới /dashboard
/login  /signup  /onboarding    Đăng nhập (email, Google), chọn mục tiêu, bài kiểm tra xếp lớp (tùy chọn)
/dashboard                      Tổng quan cá nhân
/search?q=                      Tìm kiếm toàn hệ thống (EN/VI, có/không dấu)

/foundation                     Chọn lớp 6–12
/foundation/[grade]             Tổng quan lớp: tiến độ, 10 mục
/foundation/[grade]/ipa
/foundation/[grade]/grammar                 → /[slug]
/foundation/[grade]/vocabulary              → /[topic]
/foundation/[grade]/collocations            → /[topic]
/foundation/[grade]/phrasal-verbs           → /[topic]
/foundation/[grade]/word-families
/foundation/[grade]/stress-rules            → /[slug]
/foundation/[grade]/exercises               → /[id]
/foundation/[grade]/tests                   (dẫn tới Test Center đã lọc sẵn)
/foundation/[grade]/games                   (dẫn tới Games với nguồn là lớp này)

/ielts                          Chọn cấp Beginner / Intermediate / Upper-Intermediate / Advanced
/ielts/[level]                  Tổng quan cấp
/ielts/[level]/ipa              (cả bốn cấp)
/ielts/[level]/vocabulary       → /[topic] (tab Vocabulary / Collocations / Phrasal Verbs)
/ielts/[level]/grammar          → /[slug] (bài học + bài kiểm tra cuối bài)
/ielts/[level]/listening        → /[id] (luyện) → kết quả /attempts/[attemptId]
/ielts/[level]/reading          → /[id]
/ielts/[level]/writing          → /guides/[slug], /prompts/[id] (viết + AI chữa)
/ielts/[level]/speaking         → /guides/[slug], /prompts/[id] (ghi âm + AI nhận xét)

/tests                          Test Center
/tests/foundation/[grade]       Giữa kì 1, Cuối kì 1, Giữa kì 2, Cuối kì 2, Tổng quát
/tests/ielts                    Listening, Reading, Writing, Speaking, Full Mock
/tests/[testId]/take            Giao diện làm bài (đồng hồ, đánh dấu câu, tự lưu)
/attempts/[attemptId]           Kết quả, đáp án, giải thích, bản đồ điểm yếu
/history                        Lịch sử làm bài

/games                          Danh sách trò chơi
/games/[type]?source=…          Flashcards, Word Matching, Multiple Choice, Fill in the Blanks,
                                Sentence Building, Word Scramble, Spelling Challenge,
                                Grammar Challenge, Listening Quiz, Vocabulary Race

/review                         Trung tâm ôn tập: hôm nay, quá hạn, từ khó, ngữ pháp khó, đã nhớ chắc
/notebook                       Sổ tay: từ, collocation, quy tắc, câu nói đã sửa, lỗi hay mắc
/speaking                       Speaking Studio: ngân hàng câu hỏi, /mock, /examiner, /history, /demo
/collocations/[pattern]         Thư viện collocation theo mẫu ghép
/progress                       Tiến độ ngày, tuần, 30 ngày và lịch học
/mistakes                       Sổ lỗi sai
/profile  /settings             Mục tiêu hằng ngày, giọng đọc, dark mode, xuất dữ liệu

/admin                          (editor, admin) Nội dung, ngân hàng câu hỏi, hàng chờ duyệt, nhập dữ liệu
```

### 3.2 User flow chính

1. **Lần đầu**: Đăng ký → Onboarding (chọn "Học theo lớp" hoặc "Luyện IELTS", chọn lớp / band mục tiêu, số phút mỗi ngày) → làm bài xếp lớp 15 phút (tùy chọn) → Dashboard gợi ý bài đầu tiên.
2. **Học một bài**: Dashboard → "Bài tiếp theo" → đọc bài (đánh dấu đã hiểu, thêm từ vào Notebook) → bài tập cuối bài → kết quả và giải thích → câu sai tự vào Mistake Notebook, từ mới tự vào hàng SRS → cập nhật tiến độ, XP, streak.
3. **Ôn tập hằng ngày**: Dashboard thông báo "12 thẻ cần ôn" → /review (flashcard FSRS) → câu sai trong Mistake Notebook đến hạn ôn → game ngắn.
4. **Làm đề**: Test Center → chọn đề → làm bài có đồng hồ (tự lưu, mất mạng không mất bài) → nộp → điểm, band ước lượng, giải thích, bản đồ điểm yếu → gợi ý bài ôn.
5. **Writing**: Đọc hướng dẫn dạng bài → chọn đề → viết (đếm từ, đồng hồ, tự lưu nháp) → gửi AI → nhận band ước lượng 4 tiêu chí + lỗi được tô màu trong bài + gợi ý nâng cấp → viết lại và so sánh hai phiên bản.
6. **Speaking**: Chọn part và đề → (Part 2: 1 phút chuẩn bị, 2 phút nói) → ghi âm → xem transcript (có thể sửa nếu STT nghe nhầm) → AI nhận xét FC, LR, GRA; Pronunciation hiển thị riêng từ phân tích audio, có ghi chú giới hạn.

---

## 4. Database schema (PostgreSQL / Supabase)

Chia 5 nhóm, tách bạch đúng yêu cầu: dữ liệu người dùng, nội dung học, bài tập / câu hỏi, đáp án, kết quả, tiến độ, từ vựng, lịch sử ôn tập.

### 4.1 Người dùng

| Bảng | Cột chính |
|---|---|
| `profiles` | `id` (= auth.users.id), `display_name`, `role` (student / editor / admin), `track` (foundation / ielts), `grade`, `target_band`, `daily_goal_minutes`, `ui_prefs` jsonb, `created_at` |
| `user_stats` | `user_id`, `xp`, `level`, `streak_current`, `streak_best`, `last_active_date`, `total_minutes` |
| `ai_usage` | `user_id`, `date`, `feature`, `requests`, `input_tokens`, `output_tokens` (để giới hạn và theo dõi chi phí) |

### 4.2 Cấu trúc chương trình và nội dung

| Bảng | Cột chính |
|---|---|
| `programs` | `id`, `code` (foundation / ielts), `title_en`, `title_vi` |
| `levels` | `id`, `program_id`, `code` (g6…g12, beginner…advanced), `title_en`, `title_vi`, `band_min`, `band_max`, `order` |
| `topics` | `id`, `slug`, `title_en`, `title_vi`, `program_id`, `textbook_ref` (ví dụ "Global Success 6 – Unit 1"), `order` |
| `level_topics` | `level_id`, `topic_id`, `order` |
| `lessons` | `id`, `level_id`, `topic_id`?, `kind` (ipa, grammar, stress_rule, writing_guide, speaking_guide, reading_skill, listening_skill), `slug`, `title_en`, `title_vi`, `summary`, `body` jsonb (mảng block có kiểu), `order`, `est_minutes`, `tags` text[], `search_doc` tsvector |
| `lexical_items` | `id`, `type` (word, collocation, phrasal_verb, idiom), `headword`, `ipa_uk`, `ipa_us`, `pos`, `meaning_vi`, `definition_en`, `usage_vi`, `register`, `cefr`, `common_mistakes` jsonb, `audio_path`?, `search_doc` |
| `lexical_examples` | `id`, `item_id`, `en`, `vi`, `analysis_vi`?, `order` |
| `lexical_relations` | `item_id`, `relation` (synonym, near_synonym, antonym), `target_item_id`? hoặc `target_text`, `note_vi` |
| `topic_items` | `topic_id`, `item_id`, `level_id`, `group` (vocabulary / collocation / phrasal_verb), `order` |
| `word_families` | `id`, `root`, `level_id`? |
| `word_family_members` | `family_id`, `item_id`? hoặc `form`, `pos`, `ipa`, `meaning_vi`, `example_en`, `example_vi` |
| `media_assets` | `id`, `kind` (audio, image, video_embed), `storage_path` hoặc `external_url`, `provider`, `duration_s`, `credit`, `license_note` |
| `passages` | `id`, `title`, `body` (đoạn văn có id đoạn để tô sáng bằng chứng), `word_count`, `topic_id`, `level_id` |
| `listening_scripts` | `id`, `section_no` (1–4), `speakers` jsonb, `segments` jsonb (lời thoại + mốc thời gian), `audio_asset_id` |
| `prompts` | `id`, `skill` (writing / speaking), `task` (t1_line, t1_process, t2_opinion, sp_part1…), `level_id`, `topic_id`, `text`, `visual` jsonb (dữ liệu biểu đồ để vẽ) / `image_asset_id`, `cue_card` jsonb |
| `sample_answers` | `id`, `prompt_id`, `band`, `text`, `annotations` jsonb (đoạn được giải thích), `audio_asset_id`? |

### 4.3 Bài tập, câu hỏi, đáp án

| Bảng | Cột chính |
|---|---|
| `exercises` | `id`, `lesson_id`? / `level_id`, `kind` (practice, lesson_quiz, placement), `title`, `instructions` |
| `tests` | `id`, `program_id`, `level_id`, `test_type` (midterm_1, final_1, midterm_2, final_2, comprehensive, ielts_listening, ielts_reading, ielts_writing, ielts_speaking, ielts_mock), `duration_min`, `blueprint` jsonb (ma trận), `scoring` (scale_10 / band) |
| `test_sections` | `id`, `test_id`, `order`, `title`, `skill`, `passage_id`?, `listening_script_id`?, `prompt_id`?, `instructions` |
| `questions` | `id`, `exercise_id`? / `section_id`?, `order`, `group_label`, `type` (mcq, multi_select, gap_fill, tfng, ynng, matching_headings, matching_info, matching_features, sentence_completion, summary_completion, short_answer, form_completion, map_labelling, word_form, sentence_transformation, sentence_order, odd_pronunciation, odd_stress, error_identification…), `stem` jsonb, `options` jsonb, `points`, `difficulty` (1–4), `skill_tags` text[] |
| `answer_keys` | `question_id`, `accepted` jsonb (nhiều đáp án được chấp nhận, quy tắc viết hoa, giới hạn số từ), `explanation_vi`, `explanation_en`?, `evidence` jsonb (vị trí trong bài đọc hoặc mốc thời gian trong bài nghe), `trap_note_vi`? — **client không đọc trực tiếp** |

### 4.4 Kiểm duyệt và nguồn (gắn với mọi nội dung)

| Bảng | Cột chính |
|---|---|
| `content_meta` | `entity_type`, `entity_id`, `review_status` (ai_draft, in_review, approved, rejected), `author` (ví dụ "Claude – AI draft" hoặc tên giáo viên), `reviewed_by`, `reviewed_at`, `version`, `suitable_levels` |
| `sources` | `id`, `title`, `url`, `publisher`, `kind` (curriculum, dictionary, exam_format, video), `accessed_at`, `note` |
| `content_sources` | `entity_type`, `entity_id`, `source_id`, `note` |
| `content_reports` | `user_id`, `entity_type`, `entity_id`, `message`, `status` (người học báo lỗi nội dung) |

### 4.5 Kết quả, tiến độ, ôn tập

| Bảng | Cột chính |
|---|---|
| `attempts` | `id`, `user_id`, `test_id`? / `exercise_id`?, `mode` (practice / exam), `started_at`, `submitted_at`, `time_spent_s`, `raw_score`, `max_score`, `scaled_score` (thang 10), `band_estimate`, `tag_breakdown` jsonb |
| `attempt_answers` | `attempt_id`, `question_id`, `response` jsonb, `is_correct`, `points`, `flagged` |
| `lesson_progress` | `user_id`, `lesson_id`, `status` (not_started, in_progress, completed), `percent`, `time_spent_s`, `last_seen_at` |
| `study_sessions` | `user_id`, `started_at`, `ended_at`, `activity`, `ref_id` (để tính tổng thời gian học, lịch sử) |
| `srs_cards` | `id`, `user_id`, `item_id`, `due`, `stability`, `difficulty`, `elapsed_days`, `scheduled_days`, `reps`, `lapses`, `state` (các trường của FSRS) |
| `review_logs` | `card_id`, `rating` (again / hard / good / easy), `reviewed_at`, `state_before`, `elapsed_days` |
| `notebook_entries` | `user_id`, `item_id`? / `custom_text`, `note`, `tags`, `created_at` |
| `mistakes` | `user_id`, `question_id`, `attempt_id`, `skill_tags`, `wrong_response`, `times_wrong`, `next_review_at`, `resolved_at` |
| `writing_submissions` | `id`, `user_id`, `prompt_id`, `text`, `word_count`, `time_spent_s`, `feedback` jsonb, `model`, `created_at`, `revision_of`? |
| `speaking_submissions` | `id`, `user_id`, `prompt_id`, `audio_path`, `transcript`, `transcript_edited`, `stt_provider`, `feedback` jsonb, `pronunciation` jsonb? (chỉ khi có phân tích audio) |
| `game_sessions` | `user_id`, `game_type`, `source` (level / topic), `score`, `accuracy`, `xp_earned`, `duration_s`, `created_at` |
| `daily_goals` | `user_id`, `date`, `target_minutes`, `done_minutes`, `target_reviews`, `done_reviews` |

**Tìm kiếm**: cột `search_doc` (tsvector) trên `lessons`, `lexical_items`, `topics`, `prompts`, ghép từ trường tiếng Anh và tiếng Việt đã qua `unaccent` (gõ "moi truong" vẫn ra "môi trường"). Thêm chỉ mục `pg_trgm` cho tìm gần đúng khi gõ sai chính tả. Một hàm SQL `search_all(q, scope)` trả kết quả theo nhóm.

**Thống kê điểm yếu**: view `user_skill_stats` tổng hợp tỷ lệ đúng theo `skill_tags` từ `attempt_answers`, dùng cho dashboard và gợi ý bài.

---

## 5. API và dịch vụ bên ngoài

| Dịch vụ | Dùng cho | Bắt buộc? | Ghi chú |
|---|---|---|---|
| **Supabase** | Postgres, Auth (email, Google OAuth), Storage, RLS | Có | Gói Free đủ để phát triển; gói Free tạm dừng dự án sau một thời gian không hoạt động |
| **Vercel** | Hosting Next.js | Có (hoặc host khác chạy Node) | Gói Hobby chỉ cho mục đích phi thương mại |
| **Anthropic Claude API** | Chữa Writing, nhận xét Speaking từ transcript, giải thích kiến thức theo yêu cầu, hỗ trợ soạn nháp nội dung | Có cho tính năng AI | Gọi từ server, structured output (JSON theo schema) để giao diện hiển thị lỗi chính xác theo vị trí |
| **Azure AI Speech** (đề xuất) | (1) TTS neural để tạo audio Listening nhiều giọng (Anh, Úc, Mỹ…); (2) STT cho Speaking; (3) **Pronunciation Assessment** chấm phát âm từ audio thật | Nên có | Một nhà cung cấp làm được cả 3 việc. Lựa chọn khác: Google Cloud TTS/STT, OpenAI Whisper (STT), ElevenLabs (TTS) nhưng không có chấm phát âm |
| **Web Speech API** (trình duyệt) | Đọc từ vựng miễn phí; STT dự phòng | Không | Chrome/Edge hỗ trợ nhận dạng giọng nói, Safari một phần, Firefox không có. Chỉ dùng làm phương án dự phòng |
| **YouTube embed** | Video hướng dẫn IPA | Không | Chỉ nhúng, không tải về |
| Sentry (tùy chọn) | Theo dõi lỗi | Không | Có gói miễn phí |

### 5.1 Chiến lược AI: miễn phí / rất rẻ trước, trả phí sau

Code gọi AI qua một giao diện chung (`lib/ai/provider.ts`). Đổi nhà cung cấp hoặc mô hình chỉ cần đổi biến môi trường `AI_PROVIDER` và `AI_MODEL`. Định dạng phản hồi (JSON theo schema) giữ nguyên, nên giao diện không phải sửa.

| Giai đoạn | Chữa Writing / Speaking | Chuyển giọng nói thành văn bản | Chấm phát âm | Audio Listening |
|---|---|---|---|---|
| **Bắt đầu (0 đồng hoặc gần 0)** | Phương án A: `claude-haiku-5-5`, khoảng 0,003 USD (≈ 80 đồng) mỗi bài, cần nạp tối thiểu một ít credit (ví dụ 5 USD ≈ 1.500 bài). Phương án B: một API có gói miễn phí (ví dụ Gemini API free tier), 0 đồng nhưng giới hạn lượt và **dữ liệu bài viết có thể được nhà cung cấp dùng để cải thiện sản phẩm** | Web Speech API của trình duyệt (miễn phí, chạy trên Chrome / Edge / Safari, không chạy trên Firefox) | Azure Speech gói miễn phí F0 (có giới hạn giờ audio mỗi tháng); hết hạn mức thì ghi "Chưa đánh giá phát âm" | Azure TTS gói miễn phí F0 (giới hạn ký tự mỗi tháng), tạo một lần và lưu lại |
| **Nâng cấp sau** | `claude-sonnet-5-5` (≈ 0,05–0,07 USD/bài) hoặc `claude-opus-5-5` (≈ 0,09–0,13 USD/bài) | Azure STT trả phí | Azure Pronunciation Assessment trả phí | Không đổi |

**Khuyến nghị**: phương án A (Claude Haiku 5.5). Chi phí gần như bằng 0, không phải chấp nhận việc dữ liệu học sinh bị dùng để huấn luyện, và chất lượng chữa bài ổn định hơn. Hạn mức gói miễn phí và giá sẽ được kiểm tra lại khi tới Phase 7.

### 5.2 Các endpoint nội bộ chính

| Endpoint / Action | Mô tả |
|---|---|
| `submitAttempt(attemptId, answers)` | Chấm điểm ở server, lưu kết quả, ghi Mistake Notebook, cập nhật XP |
| `saveAttemptDraft` | Tự lưu khi đang làm bài |
| `POST /api/ai/writing-feedback` | Nhận `{promptId, text}` → trả JSON: band ước lượng 4 tiêu chí kèm lý do, danh sách lỗi `{start, end, category, severity: error / suggestion / style, explanation_vi, fix}`, gợi ý nâng cấp từ vựng và ngữ pháp, nhận xét bố cục và lập luận |
| `POST /api/ai/speaking-feedback` | Nhận audio → STT → (Pronunciation Assessment) → Claude nhận xét transcript |
| `POST /api/ai/explain` | Giải thích một câu sai, một cấu trúc ngữ pháp (có cache để câu hỏi trùng không tốn phí lại) |
| `GET /api/search` | Tìm kiếm toàn hệ thống |
| `reviewCard(cardId, rating)` | Cập nhật FSRS |
| `/api/admin/*` | CRUD nội dung, đổi trạng thái kiểm duyệt (chỉ editor / admin) |

### Nguyên tắc cho AI chữa bài

- Tách rõ **lỗi thật** (sai ngữ pháp, sai collocation, sai nghĩa, sai yêu cầu đề) với **gợi ý phong cách** (cách diễn đạt khác hay hơn nhưng bản gốc không sai). Giao diện dùng màu khác nhau cho hai loại.
- Band chỉ là **ước lượng tham khảo**, có câu giải thích căn cứ theo mô tả band công khai của IELTS, không phải điểm chính thức.
- Speaking: FC, LR, GRA nhận xét từ transcript. **Pronunciation không được chấm từ văn bản**. Nếu có Azure Pronunciation Assessment thì hiển thị các chỉ số accuracy / fluency / prosody từ audio, ghi chú "chỉ số tham khảo của máy, không quy đổi trực tiếp thành band". Nếu không có thì ghi "Chưa đánh giá phát âm".
- Lưu ý: STT có thể "sửa" lỗi ngữ pháp của người nói hoặc nghe nhầm. Người học được sửa transcript trước khi gửi, và AI được dặn không bắt lỗi những chỗ có thể do STT.
- Giới hạn lượt dùng (ví dụ 10 bài Writing và 15 lượt Speaking mỗi ngày cho mỗi tài khoản, cấu hình được).

---

## 6. Cấu trúc thư mục dự án

```
mushmallow-english/
├─ app/
│  ├─ (marketing)/page.tsx                trang giới thiệu
│  ├─ (auth)/login, signup, onboarding
│  ├─ (app)/layout.tsx                    sidebar, thanh tìm kiếm, theme
│  │  ├─ dashboard/
│  │  ├─ search/
│  │  ├─ foundation/[grade]/[section]/[slug]/
│  │  ├─ ielts/[level]/[skill]/[...slug]/
│  │  ├─ tests/ , attempts/[id]/ , history/
│  │  ├─ games/[type]/
│  │  ├─ review/ , notebook/ , mistakes/
│  │  └─ profile/ , settings/
│  ├─ admin/                              CMS và hàng chờ duyệt
│  └─ api/ai/{writing-feedback,speaking-feedback,explain}/route.ts, api/search/route.ts
├─ components/
│  ├─ ui/                                 shadcn/ui
│  ├─ layout/                             Sidebar, Topbar, MobileNav, CommandSearch
│  ├─ content/                            Block renderers: Formula, Example, MistakeBox, Diagram, VideoEmbed…
│  ├─ vocab/                              WordCard, WordFamilyTable, IPAChart
│  ├─ quiz/                               QuestionRenderer theo từng type, Timer, QuestionNav
│  ├─ listening/                          AudioPlayer (tốc độ, tua), TranscriptView
│  ├─ reading/                            PassagePane (chia đôi màn hình, tô sáng)
│  ├─ writing/ speaking/                  Editor, Recorder, FeedbackView
│  ├─ games/                              mỗi game một component
│  └─ dashboard/                          StatTiles, ProgressRings, WeakSkills, StreakCalendar
├─ lib/
│  ├─ supabase/ (client, server, middleware)
│  ├─ scoring/ (chấm theo từng dạng câu, quy đổi thang 10, bảng band)
│  ├─ srs/ (bọc ts-fsrs)
│  ├─ ai/ (client Claude, prompt, schema JSON phản hồi, giới hạn lượt)
│  ├─ speech/ (STT, TTS, pronunciation)
│  ├─ search/
│  └─ validation/ (Zod schema dùng chung cho content và form)
├─ content/                               NGUỒN NỘI DUNG (dữ liệu, không phải code)
│  ├─ schema/                             Zod schema cho lesson, item, question, test…
│  ├─ foundation/grade-6/{grammar,vocabulary,collocations,phrasal-verbs,word-families,ipa,stress,exercises,tests}/*.json
│  ├─ ielts/{topics,grammar,listening,reading,writing,speaking,ipa}/*.json
│  └─ sources.json
├─ scripts/
│  ├─ content-validate.ts                 kiểm tra schema, IPA rỗng, đáp án thiếu giải thích, link hỏng
│  ├─ content-seed.ts                     upsert vào Supabase
│  └─ generate-audio.ts                   tạo audio Listening từ script bằng TTS
├─ supabase/
│  ├─ migrations/*.sql                    schema, RLS, hàm search
│  └─ seed.sql
├─ public/ (icon, manifest)
├─ tests/ (unit: Vitest · e2e: Playwright)
├─ docs/ (PLAN.md, CONTENT_GUIDE.md, DESIGN_SYSTEM.md)
└─ .env.example                          chỉ tên biến, không có giá trị bí mật
```

---

## 7. Hệ thống thiết kế (Pastel Vintage)

| Token | Light | Dark | Dùng cho |
|---|---|---|---|
| `background` (nền, xanh dương pastel) | `#EAF2FA` | `#161D26` | Nền trang (đổi từ màu kem theo yêu cầu, 05/12/2026) |
| `card` (thẻ) | `#FFFFFF` | `#1F2833` | Card, panel |
| `ink` (chữ) | `#2F2A26` | `#EDE6DA` | Chữ chính |
| `butter` (vàng) | `#F6E3A1` | `#C9B26A` | Highlight, XP, streak |
| `blush` (hồng) | `#F4C9CF` | `#C58C95` | Lỗi sai (nhẹ), Writing |
| `sky` (xanh dương) | `#BFD8EE` | `#7FA3C4` | Thông tin, Listening, liên kết |
| `sage` (xanh lá) | `#CDE3C8` | `#8FB38A` | Đúng, hoàn thành, Reading |
| `lavender` (phụ) | `#DCD3EE` | `#A497C4` | Speaking, Grammar (dùng ít) |

- Màu nền chữ đạt tương phản WCAG AA: chữ trên nền pastel dùng màu `ink` đậm, không dùng chữ trắng trên pastel.
- Font: **Be Vietnam Pro** (giao diện, hỗ trợ tiếng Việt rất tốt) và **Lora** (tiêu đề, cảm giác vintage); IPA hiển thị bằng font có đủ ký tự IPA (Noto Sans có hỗ trợ).
- Bo góc mềm, viền mảnh, bóng rất nhẹ, không dùng gradient đậm.
- Trang học: chiều rộng đọc khoảng 70 ký tự, khoảng cách dòng 1.7, khối "Công thức", "Lưu ý", "Lỗi sai" có màu nền riêng dễ nhận ra.
- Sidebar thu gọn được trên desktop, chuyển thành thanh điều hướng dưới trên điện thoại. Tìm kiếm mở bằng `Ctrl/Cmd + K`.

---

## 8. Kế hoạch phát triển theo phase

Mỗi phase kết thúc bằng: kiểm tra code (lint, type-check), chạy thử, chạy test, báo cáo cái đã xong và cái chưa xong, **chờ anh/chị xác nhận** trước khi sang phase sau.

| Phase | Nội dung | Kết quả kiểm chứng được |
|---|---|---|
| **1. Project Setup & Design System** | Khởi tạo Next.js + TS + Tailwind + shadcn/ui, design tokens, light/dark mode, layout (sidebar, topbar, mobile nav), các component nền (Card, Badge, Tabs, Callout, Formula, Example, MistakeBox, EmptyState, ErrorState, Skeleton), trang `/design` trưng bày component, ESLint/Prettier/Vitest/Playwright, `.env.example` | Ứng dụng chạy được, ảnh chụp giao diện desktop và mobile, test chạy xanh |
| **2. Authentication & Database** | Supabase migrations (toàn bộ schema mục 4), RLS, đăng nhập email và Google, onboarding, middleware bảo vệ route, khung content pipeline (Zod schema, validate, seed), hàm tìm kiếm | Đăng ký / đăng nhập thật, seed được dữ liệu mẫu, test RLS (người A không đọc được dữ liệu người B) |
| **3. Dashboard & English Foundation** | Dashboard, toàn bộ trang Foundation, renderer cho mọi loại block, word family, IPA, bài tập có chấm, tiến độ, tìm kiếm EN/VI. **Nội dung: trọn vẹn lớp 6** (sau đó mở rộng 7–12 theo từng đợt) | Học sinh học trọn một unit lớp 6 từ đầu đến cuối, tìm được từ bằng tiếng Việt không dấu |
| **4. IELTS Academy** | 4 cấp, Vocabulary + flashcard SRS + Notebook, Grammar + bài kiểm tra cuối bài, Reading (chia đôi màn hình, tô bằng chứng), Listening (audio TTS, tốc độ, transcript có mốc thời gian), hướng dẫn Writing / Speaking (chưa có AI). **Nội dung: trọn vẹn cấp Beginner** + 10 chủ đề từ vựng đầu | Làm một bài Reading và một bài Listening hoàn chỉnh, có band ước lượng và giải thích |
| **5. Test Center** | Trình làm đề chung (đồng hồ, đánh dấu, tự lưu, nộp, chấm), 5 loại đề Foundation, 5 loại đề IELTS, lịch sử, bản đồ điểm yếu. Nội dung: đủ 5 đề lớp 6 + 1 mini mock IELTS | Làm hết một đề, mất mạng giữa chừng không mất bài |
| **6. Learning Games** | 10 trò chơi, lấy dữ liệu từ ngân hàng từ / câu hỏi theo lớp hoặc chủ đề, XP, cấp độ, streak, thống kê | Chơi được cả 10 game với dữ liệu thật |
| **7. AI Writing & Speaking Feedback** | Tích hợp Claude (structured output), chữa bài tô màu theo vị trí, so sánh bản viết lại, ghi âm + STT + Pronunciation Assessment, giới hạn lượt, xử lý lỗi và hết hạn mức | Gửi bài viết thật và nhận phản hồi; test với bài mẫu có lỗi biết trước |
| **8. Learning Analytics & Personalisation** | Dashboard đầy đủ (thời gian học, tiến độ, điểm, từ đã học, điểm yếu, lịch sử), mục tiêu hằng ngày, gợi ý bài tiếp theo theo điểm yếu, Mistake Notebook có lịch ôn | Gợi ý thay đổi đúng sau khi làm sai nhiều một chủ điểm |
| **9. PWA, Responsive & Testing** | Service worker, cài lên điện thoại, offline cho bài đã xem / flashcard, đồng bộ lại, kiểm tra accessibility (bàn phím, screen reader, tương phản), tối ưu hiệu năng, bộ test e2e đầy đủ | Lighthouse (PWA, Accessibility, Performance), cài được trên Android / iOS |

Nội dung cho lớp 7–12 và các cấp IELTS còn lại sẽ được bổ sung song song từ Phase 3 trở đi theo từng đợt, mỗi đợt đều qua `content:validate`.

### Phase 10: Lộ trình IELTS 90 ngày (band 5.0 → mục tiêu 6.5–7.0+)

- **Đã có**: kiểm tra đầu vào 25 câu, 90 ngày học (12 tuần và 6 ngày cuối khoá), phiên học 30 phút có đồng hồ và lưu tiến độ, kiểm tra tuần, bài cuối khoá cùng 10 mảng với đầu vào, báo cáo tiến bộ, thẻ lộ trình trên Bảng điều khiển.
- **Chưa làm, chờ duyệt**: AI Speaking Studio (ghi âm, nghe lại, chuyển giọng nói thành văn bản, tô lỗi theo màu, câu mẫu theo band, lịch sử nói), thư viện collocation theo loại, mở rộng các bài ngữ pháp cũ lên 15 ví dụ và 15–20 câu.
- Lịch ôn từ dùng FSRS thay cho mốc cố định 1/3/7/14/30 ngày.

---

### Phase 11: AI Speaking Studio

- Luyện từng câu (ghi, tạm dừng, nghe lại, ghi lại, gợi ý từ), thi thử có giờ, giám khảo AI theo lượt (không phải thoại thời gian thực), lịch sử và lỗi lặp lại.
- Chuyển giọng nói thành văn bản: Azure Speech nếu có `AZURE_SPEECH_KEY` + `AZURE_SPEECH_REGION`, nếu không thì bộ nhận dạng của trình duyệt, cuối cùng là tự gõ. Văn bản gốc luôn được giữ riêng với bản sửa.
- Phát âm chỉ có điểm khi Azure phân tích âm thanh (30 giây đầu, thang 100, không quy đổi ra band).
- Phân tích và câu trả lời mẫu cần `ANTHROPIC_API_KEY`. Không có khoá thì trang nói rõ; `/speaking/demo` là ví dụ soạn sẵn có nhãn.
- Lệnh gọi thật tới AI và Azure chưa được chạy thử vì môi trường phát triển không có khoá.

### Phase 12: Collocation, sổ tay, tiến độ

- Thư viện 8 mẫu ghép. 51 cụm mới có đủ cách dùng, cách nói khác, lỗi thường gặp; phần lớn cụm cũ mới có nghĩa, định nghĩa và ví dụ.
- Sổ tay nhận mục tự viết, vào chung lịch ôn FSRS. Trang tiến độ đọc từ `learning_days` và `skill_accuracy`.

## 9. Offline và online

| Chức năng | Offline được? | Ghi chú |
|---|---|---|
| Đọc bài học, từ vựng, ngữ pháp đã mở trước đó | Có | Cache bởi service worker |
| Flashcard / SRS | Có | Lưu IndexedDB, đồng bộ khi có mạng |
| Bài tập và đề trắc nghiệm đã tải | Có (chế độ luyện) | Ở chế độ offline, đáp án được tải cùng đề nên chỉ dùng cho luyện tập; điểm chính thức chấm ở server khi đồng bộ |
| Game | Có | Với bộ dữ liệu đã tải |
| Nghe phát âm từ (TTS trình duyệt) | Có | Phụ thuộc giọng có sẵn trên máy |
| Audio Listening | Có, nếu đã tải về | Nút "Tải để nghe offline" |
| Tìm kiếm | Một phần | Offline tìm trong nội dung đã cache |
| Đăng nhập, đồng bộ tiến độ | Không | Hàng đợi, gửi lại khi có mạng |
| AI chữa Writing / Speaking, STT, chấm phát âm | Không | Cần API bên ngoài |
| Bản nháp Writing | Có | Lưu cục bộ, gửi chấm khi online |

---

## 10. Chi phí tiềm năng và giới hạn kỹ thuật

### 10.1 Chi phí (ước tính, cần kiểm tra lại giá tại thời điểm triển khai)

| Hạng mục | Giai đoạn phát triển / ít người dùng | Khi có nhiều người dùng |
|---|---|---|
| Vercel | Hobby: miễn phí (phi thương mại) | Pro: khoảng 20 USD/thành viên/tháng |
| Supabase | Free: miễn phí, giới hạn dung lượng DB và Storage | Pro: khoảng 25 USD/tháng trở lên |
| Tên miền | khoảng 10–15 USD/năm (tùy chọn) | |
| Claude API (Writing) | Một bài chữa ≈ 3.000 token vào + 4.000–6.000 token ra (gồm phần suy luận). Với `claude-haiku-5-5` (0,10 USD / 0,50 USD mỗi triệu token): **khoảng 0,003 USD/bài**. Với `claude-opus-5-5` (4 USD / 20 USD mỗi triệu token vào / ra): **khoảng 0,09–0,13 USD/bài**. Với `claude-sonnet-5-5` (2 USD / 10 USD): **khoảng 0,05–0,07 USD/bài** | 1.000 bài/tháng ≈ 50–130 USD |
| Claude API (Speaking, giải thích) | Ít hơn Writing mỗi lượt | Có cache câu giải thích trùng lặp |
| Azure Speech TTS | Tạo audio **một lần** cho mỗi bài nghe, chi phí nhỏ (vài chục đến vài trăm bài nghe vẫn ở mức vài USD đến vài chục USD) | Không tăng theo số người học |
| Azure STT + Pronunciation Assessment | Tính theo giờ audio; có gói miễn phí hằng tháng | Tăng theo số lượt Speaking, cần giới hạn lượt |

Giá token Claude ở trên lấy theo bảng giá hiện hành của Anthropic; giá Vercel, Supabase, Azure là số tham khảo, sẽ kiểm tra lại khi đăng ký.

### 10.2 Giới hạn kỹ thuật cần biết

1. **Band điểm là ước lượng**: Listening / Reading quy đổi theo bảng phổ biến; Writing / Speaking do AI ước lượng. Không thay thế giám khảo.
2. **Chấm phát âm** chỉ có ý nghĩa khi phân tích audio thật, và chỉ số của máy không trùng khớp hoàn toàn với tiêu chí Pronunciation của IELTS.
3. **Audio Listening tạo bằng TTS**: giọng neural hiện nay rất tự nhiên, nhưng vẫn khác bản thu người thật (ít tiếng ồn nền, ít ngắt lời). Có thể thay bằng bản thu thật sau mà không đổi code.
4. **Khối lượng nội dung** rất lớn; nội dung AI soạn cần giáo viên duyệt để đạt trạng thái `approved`.
5. **iOS**: PWA trên iPhone có hạn chế (ghi âm và thông báo phụ thuộc phiên bản iOS, dung lượng cache có thể bị xóa).
6. **Web Speech API** không chạy trên Firefox, nên không dùng làm giải pháp chính.
7. **Môi trường làm việc của tôi** là container tạm thời trên cloud: code phải được đẩy lên một kho GitHub sau mỗi phase, nếu không sẽ mất khi phiên kết thúc (xem mục 11).

---

## 11. Các quyết định đã chốt (05/12/2026)

| # | Vấn đề | Quyết định |
|---|---|---|
| 1 | Kho lưu code | Tôi không có quyền tạo repo trên tài khoản GitHub của anh/chị. Anh/chị tạo một repo trống `mushmallow-english` và cài Claude GitHub App cho repo đó, sau đó tôi gắn repo vào phiên làm việc và đẩy code lên |
| 2 | Tài khoản dịch vụ | Chưa có. Phase 1 không cần. Đến Phase 2 tôi sẽ hướng dẫn tạo Supabase (miễn phí); Vercel, Azure, Anthropic tạo khi cần |
| 3 | Mô hình AI | Miễn phí / rất rẻ trước, trả phí sau (mục 5.1) |
| 4 | Người duyệt nội dung | Anh/chị (tài khoản vai trò `admin`) |
| 5 | Người dùng khách | Được học không cần đăng nhập; AI chữa bài và lưu tiến độ lâu dài cần đăng nhập |
| 6 | Ưu tiên nội dung | Lớp 6 và IELTS (bắt đầu từ cấp Beginner) |
| 7 | Tên 4 cấp IELTS | Beginner / Intermediate / Upper-Intermediate / Advanced |
| 8 | Tên phần mềm | **Mushmallow English** |

## 12. Nguồn đã tham khảo khi lập kế hoạch

- Báo Đại Đoàn Kết, về đề tiếng Anh tuyển sinh lớp 10 Hà Nội 2025 (40 câu trắc nghiệm, 60 phút): https://daidoanket.vn/giao-vien-du-doan-diem-tieng-anh-thi-lop-10-ha-noi-pho-bien-6-diem.html
- Tiền Phong, Hà Nội công bố cấu trúc định dạng đề minh họa thi lớp 10 năm 2025: https://tienphong.vn/ha-noi-cong-bo-cau-truc-dinh-dang-de-minh-hoa-7-mon-thi-lop-10-nam-2025-post1668154.tpo
- HOCMAI, đề thi tuyển sinh lớp 10 môn tiếng Anh Hà Nội 2025: https://huongnghiep.hocmai.vn/thi-vao-10-de-thi-tuyen-sinh-lop-10-mon-tieng-anh-ha-noi-nam-2025-huong-dan-giai-chi-tiet
- Luật Việt Nam, Công văn 892/SGDĐT-QLT Hà Nội về tuyển sinh lớp 10 năm học 2025–2026: https://luatvietnam.vn/giao-duc/cong-van-892-sgddt-qlt-ha-noi-2025-huong-dan-tuyen-sinh-vao-lop-10-thpt-nam-hoc-2025-2026-395463-d2.html
- Anthropic, bảng giá và mã mô hình Claude (dùng cho ước tính chi phí AI).

Ở mỗi phase, tôi sẽ tra cứu thêm các nguồn cụ thể (đề minh họa, mục lục SGK, mô tả band IELTS công khai, từ điển Cambridge / Oxford cho phiên âm) và ghi vào `content/sources.json` để mỗi nội dung đều truy được nguồn.
