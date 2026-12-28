import type { Stage } from "@/types/content";

/**
 * Word targets follow the HSK 3.0 syllabus (published November 2025, in force from July 2026):
 * 300 / 500 / 1.000 / 2.000 / 3.600 / 5.400 / 11.000 words in total by the end of HSK 1 / 2 / 3 / 4 / 5 / 6 / 7–9.
 */
export const STAGES: Stage[] = [
  {
    id: "foundation",
    title: "Nhập môn",
    mark: "入",
    summary: "Pinyin, thanh điệu, nét chữ và bộ thủ.",
    href: "/nhap-mon",
    level: null,
    newWords: null,
  },
  {
    id: "hsk1",
    title: "HSK 1",
    mark: "一",
    summary: "Chào hỏi, giới thiệu bản thân, số đếm, gia đình.",
    href: "/hsk/1",
    level: 1,
    newWords: 300,
  },
  {
    id: "hsk2",
    title: "HSK 2",
    mark: "二",
    summary: "Mua sắm, đi lại, sức khỏe, thói quen hằng ngày.",
    href: "/hsk/2",
    level: 2,
    newWords: 200,
  },
  {
    id: "hsk3",
    title: "HSK 3",
    mark: "三",
    summary: "Học tập, công việc, du lịch, so sánh và kể chuyện.",
    href: "/hsk/3",
    level: 3,
    newWords: 500,
  },
  {
    id: "hsk4",
    title: "HSK 4",
    mark: "四",
    summary: "Nêu ý kiến, trao đổi về xã hội, văn hóa và cảm xúc.",
    href: "/hsk/4",
    level: 4,
    newWords: 1000,
  },
  {
    id: "hsk5",
    title: "HSK 5",
    mark: "五",
    summary: "Nhà cửa, công việc, sức khỏe, công nghệ và đời sống hiện đại.",
    href: "/hsk/5",
    level: 5,
    newWords: 1600,
  },
  {
    id: "hsk6",
    title: "HSK 6",
    mark: "六",
    summary: "Xã hội, kinh tế, khoa học, văn hóa và cách diễn đạt trang trọng.",
    href: "/hsk/6",
    level: 6,
    newWords: 1800,
  },
  {
    id: "hsk7",
    title: "HSK 7–9",
    mark: "七",
    summary: "Tính cách, cảm xúc, thiên nhiên, nghề nghiệp và cách nói tinh tế như người bản xứ.",
    href: "/hsk/7",
    level: 7,
    newWords: 5600,
  },
];
