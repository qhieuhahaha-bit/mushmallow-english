import type { FoundationSection } from "@/types/content";

/** In learning order. Kept apart from the lesson data so the dashboard does not load it. */
export const FOUNDATION_SECTIONS: FoundationSection[] = [
  { id: "thanh-dieu", title: "Thanh điệu", mark: "声", summary: "4 thanh chính và thanh nhẹ." },
  { id: "pinyin", title: "Bảng Pinyin", mark: "拼", summary: "Thanh mẫu và vận mẫu, có mẹo đọc cho người Việt." },
  {
    id: "quy-tac",
    title: "Quy tắc phát âm",
    mark: "不",
    summary: "Biến điệu của thanh 3, 一, 不 và cách viết Pinyin.",
  },
  { id: "net-chu", title: "Nét và bút thuận", mark: "永", summary: "8 nét cơ bản và thứ tự viết." },
  { id: "bo-thu", title: "Bộ thủ thông dụng", mark: "氵", summary: "Các bộ hay gặp nhất, giúp đoán nghĩa chữ." },
];

export const sectionHref = (id: FoundationSection["id"]) => `/nhap-mon/${id}`;
