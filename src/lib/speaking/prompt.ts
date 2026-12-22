import type { QuestionType } from "@/lib/content/schema";

/** What the Speaking Studio needs to know about one prompt. */
export interface StudioPrompt {
  slug: string;
  /** Title without the "Part N:" prefix. */
  title: string;
  part: 1 | 2 | 3;
  level: string;
  /** The prompt as written, for showing whole. */
  text: string;
  questions: string[];
  questionTypes: QuestionType[];
  cueCard: string[];
  hints: { en: string; vi: string }[];
}

export const QUESTION_TYPE_LABEL: Record<QuestionType, string> = {
  explanation: "Giải thích",
  comparison: "So sánh",
  evaluation: "Đánh giá",
  speculation: "Dự đoán",
  cause_effect: "Nguyên nhân, hệ quả",
  abstract: "Lập luận trừu tượng",
};
