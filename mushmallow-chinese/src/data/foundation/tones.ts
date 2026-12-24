import type { ToneInfo } from "@/types/content";

export const TONES: ToneInfo[] = [
  {
    tone: 1,
    name: "Thanh 1",
    contour: [5, 5],
    tip: "Cao và ngang. Giống thanh ngang tiếng Việt nhưng cao hơn, giữ đều đến hết âm.",
    sample: { hanzi: "妈", pinyin: "mā", meaning: "mẹ" },
  },
  {
    tone: 2,
    name: "Thanh 2",
    contour: [3, 5],
    tip: "Đi lên từ giữa giọng, gần dấu sắc nhưng kéo dài hơn.",
    sample: { hanzi: "麻", pinyin: "má", meaning: "cây gai, tê" },
  },
  {
    tone: 3,
    name: "Thanh 3",
    contour: [2, 1, 4],
    tip: "Hạ xuống thấp rồi nhấc lên, gần dấu hỏi. Trong câu, thường chỉ giữ giọng thấp mà không nhấc lên.",
    sample: { hanzi: "马", pinyin: "mǎ", meaning: "ngựa" },
  },
  {
    tone: 4,
    name: "Thanh 4",
    contour: [5, 1],
    tip: "Rơi nhanh và dứt khoát từ cao xuống thấp. Không đọc thành dấu huyền (quá thấp) hay dấu nặng (quá ngắn).",
    sample: { hanzi: "骂", pinyin: "mà", meaning: "mắng" },
  },
  {
    tone: 0,
    name: "Thanh nhẹ",
    contour: [2.5, 2],
    tip: "Ngắn và nhẹ, không mang dấu. Độ cao thay đổi theo âm đứng trước.",
    sample: { hanzi: "吗", pinyin: "ma", meaning: "trợ từ hỏi" },
  },
];
