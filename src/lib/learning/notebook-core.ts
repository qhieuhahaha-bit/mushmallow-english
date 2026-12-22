/** Notebook categories and review buckets (pure, shared by server and pages). */
export const CATEGORIES = ["vocabulary", "collocation", "grammar", "speaking_correction", "expression", "example", "mistake"] as const;
export type NotebookCategory = (typeof CATEGORIES)[number];

export const CATEGORY_LABEL: Record<NotebookCategory, string> = {
  vocabulary: "Từ vựng",
  collocation: "Collocation",
  grammar: "Quy tắc ngữ pháp",
  speaking_correction: "Sửa bài nói",
  expression: "Mẫu câu hay",
  example: "Ví dụ của tôi",
  mistake: "Lỗi hay mắc",
};

export interface EntryDetails {
  ipa?: string;
  meaningVi?: string;
  /** The corrected or better wording. */
  better?: string;
  example?: string;
  usageVi?: string;
  topic?: string;
  cefr?: string;
  /** Written by the AI, so the page can say so. */
  fromAi?: boolean;
}

interface Card {
  due: string;
  srs: { state: number; stability: number; difficulty: number; lapses: number; reps: number };
}

/** Forgotten at least twice, or rated hard so often that FSRS puts it near the top of its 1–10 scale. */
export const isDifficult = (c: Card) => c.srs.reps > 0 && (c.srs.lapses >= 2 || c.srs.difficulty >= 7.5);
/** Expected to be remembered for a month or more. */
export const isMastered = (c: Card) => c.srs.state === 2 && c.srs.stability >= 30;

const vnDay = (d: Date) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);

/** Splits the schedule into the Review Center's lists. Overdue means due before today, Vietnam time. */
export function reviewBuckets<T extends Card>(cards: T[], now: Date) {
  const today = vnDay(now);
  const due = cards.filter((c) => new Date(c.due) <= now);
  return {
    today: due.filter((c) => vnDay(new Date(c.due)) === today),
    overdue: due.filter((c) => vnDay(new Date(c.due)) < today),
    difficult: cards.filter(isDifficult),
    mastered: cards.filter(isMastered),
  };
}
