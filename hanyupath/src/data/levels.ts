import type { Stage } from "@/types/content";

/**
 * Word targets follow HSK 2.0 (cumulative 150 / 300 / 600 / 1.200).
 * To move to HSK 3.0 (cumulative 300 / 500 / 1.000 / 2.000), change `newWords` here
 * and the word lists in the hskN folders.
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
    newWords: 150,
  },
  {
    id: "hsk2",
    title: "HSK 2",
    mark: "二",
    summary: "Mua sắm, đi lại, sức khỏe, thói quen hằng ngày.",
    href: "/hsk/2",
    level: 2,
    newWords: 150,
  },
  {
    id: "hsk3",
    title: "HSK 3",
    mark: "三",
    summary: "Học tập, công việc, du lịch, so sánh và kể chuyện.",
    href: "/hsk/3",
    level: 3,
    newWords: 300,
  },
  {
    id: "hsk4",
    title: "HSK 4",
    mark: "四",
    summary: "Nêu ý kiến, trao đổi về xã hội, văn hóa và cảm xúc.",
    href: "/hsk/4",
    level: 4,
    newWords: 600,
  },
];
