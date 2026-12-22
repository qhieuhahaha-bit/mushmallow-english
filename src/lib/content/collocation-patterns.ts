import type { CollocationPattern, LexicalItem } from "./schema";

export interface PatternInfo {
  slug: string;
  pattern: CollocationPattern;
  titleEn: string;
  titleVi: string;
  /** What tends to go wrong with this kind of phrase. */
  note: string;
}

/** The ways the library is organised, main patterns first. */
export const PATTERNS: PatternInfo[] = [
  { slug: "verb-noun", pattern: "verb_noun", titleEn: "Verb + Noun", titleVi: "Động từ + danh từ", note: "Học cả cụm, vì động từ đi kèm thường không dịch thẳng từ tiếng Việt." },
  { slug: "adjective-noun", pattern: "adj_noun", titleEn: "Adjective + Noun", titleVi: "Tính từ + danh từ", note: "Thay cho big, good, very: mỗi danh từ có vài tính từ quen thuộc của nó." },
  { slug: "noun-noun", pattern: "noun_noun", titleEn: "Noun + Noun", titleVi: "Danh từ + danh từ", note: "Danh từ đứng trước bổ nghĩa cho danh từ sau và thường ở số ít." },
  { slug: "adverb-adjective", pattern: "adv_adj", titleEn: "Adverb + Adjective", titleVi: "Trạng từ + tính từ", note: "Dùng thay very để nói mức độ chính xác hơn." },
  { slug: "verb-adverb", pattern: "verb_adv", titleEn: "Verb + Adverb", titleVi: "Động từ + trạng từ", note: "Để ý vị trí của trạng từ: trước động từ hay cuối cụm." },
  { slug: "adjective-preposition", pattern: "adj_prep", titleEn: "Adjective + Preposition", titleVi: "Tính từ + giới từ", note: "Giới từ là cố định. Sau giới từ dùng danh từ hoặc V-ing." },
  { slug: "verb-preposition", pattern: "verb_prep", titleEn: "Verb + Preposition", titleVi: "Động từ + giới từ", note: "Giới từ là một phần của cụm, đừng bỏ hay thay bằng giới từ khác." },
  { slug: "other", pattern: "other", titleEn: "Other phrases", titleVi: "Cụm cố định khác", note: "Cụm từ hay gặp không thuộc các mẫu trên." },
];

export interface CollocationCard {
  text: string;
  pos: LexicalItem["pos"];
  ipa: string | null;
  cefr: string | null;
  meaningVi: string;
  definitionEn: string | null;
  usageVi: string | null;
  example: { en: string; vi: string };
  alternatives: { text: string; note: string | null }[];
  mistakes: LexicalItem["commonMistakes"];
  topic: string;
  level: string;
  reviewed: boolean;
}
