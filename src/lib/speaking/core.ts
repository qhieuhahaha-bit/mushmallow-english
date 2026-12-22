/** Pure helpers of the Speaking Studio: measurements and patterns across sessions. */
import type { ErrorTag, SpeechMetrics, StudioFeedback, VocabularyUpgrade } from "@/lib/ai/speaking-schema";

export const countWords = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Pace and pauses. `timed` comes from the recogniser; without it pauses stay unknown. */
export function speechMetrics(text: string, seconds: number, timed: { startMs: number; endMs: number }[] = []): SpeechMetrics {
  const words = countWords(text);
  const gaps = timed.slice(1).map((w, i) => (w.startMs - timed[i].endMs) / 1000);
  const long = gaps.filter((g) => g >= 1);
  return {
    words,
    seconds,
    wordsPerMinute: seconds >= 5 && words > 0 ? Math.round((60 * words) / seconds) : null,
    longPauses: timed.length > 1 ? long.length : null,
    longestPauseS: timed.length > 1 ? Math.round(10 * Math.max(0, ...gaps)) / 10 : null,
  };
}

/** Metrics of several answers taken together. */
export function mergeMetrics(all: SpeechMetrics[]): SpeechMetrics | null {
  if (!all.length) return null;
  const words = all.reduce((s, m) => s + m.words, 0);
  const seconds = all.reduce((s, m) => s + m.seconds, 0);
  const measured = all.every((m) => m.longPauses !== null);
  return {
    words,
    seconds,
    wordsPerMinute: seconds >= 5 && words > 0 ? Math.round((60 * words) / seconds) : null,
    longPauses: measured ? all.reduce((s, m) => s + m.longPauses!, 0) : null,
    longestPauseS: measured ? Math.max(...all.map((m) => m.longestPauseS!)) : null,
  };
}

/** Everyday words that carry little information when repeated. */
const BASIC = ["very good", "very", "good", "nice", "big", "bad", "happy", "a lot of", "thing", "things", "interesting", "beautiful", "important", "i think"];

export interface SessionText {
  text: string;
  feedback: StudioFeedback | null;
}

export interface RecurringError {
  tag: ErrorTag;
  sessions: number;
  count: number;
  /** Latest example. */
  example: { quote: string; corrected: string } | null;
}

/** Problems that came back in at least two sessions, most widespread first. `sessions` is newest first. */
export function recurringErrors(sessions: SessionText[]): RecurringError[] {
  const map = new Map<ErrorTag, RecurringError>();
  for (const s of sessions) {
    const seen = new Set<ErrorTag>();
    for (const i of s.feedback?.issues ?? []) {
      if (i.kind === "improvement" || i.tag === "other") continue;
      const r = map.get(i.tag) ?? { tag: i.tag, sessions: 0, count: 0, example: { quote: i.quote, corrected: i.corrected } };
      r.count++;
      if (!seen.has(i.tag)) r.sessions++;
      seen.add(i.tag);
      map.set(i.tag, r);
    }
  }
  return [...map.values()].filter((r) => r.sessions >= 2).sort((a, b) => b.sessions - a.sessions || b.count - a.count);
}

/** Basic words said in at least two sessions and at least four times in all. */
export function basicWords(sessions: SessionText[]): { word: string; count: number }[] {
  // Longest phrase first, so "very good" is not also counted as "very" and "good".
  const re = new RegExp(`\\b(${[...BASIC].sort((a, b) => b.length - a.length).join("|")})\\b`, "gi");
  const found = sessions.map((s) => (s.text.match(re) ?? []).map((w) => w.toLowerCase()));
  return BASIC.map((word) => {
    const counts = found.map((f) => f.filter((w) => w === word).length);
    return { word, count: counts.reduce((a, b) => a + b, 0), sessions: counts.filter(Boolean).length };
  })
    .filter((w) => w.sessions >= 2 && w.count >= 4)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map(({ word, count }) => ({ word, count }));
}

/** The AI's vocabulary suggestions from past sessions, newest first, each once. */
export function pastSuggestions(sessions: SessionText[], max = 6): VocabularyUpgrade[] {
  const out = new Map<string, VocabularyUpgrade>();
  for (const s of sessions) for (const v of s.feedback?.vocabulary ?? []) if (!out.has(v.suggestion.toLowerCase())) out.set(v.suggestion.toLowerCase(), v);
  return [...out.values()].slice(0, max);
}

export const ERROR_LABEL: Record<ErrorTag, string> = {
  tense: "Thì của động từ",
  articles: "Mạo từ a/an/the",
  prepositions: "Giới từ",
  agreement: "Hoà hợp chủ ngữ – động từ",
  verb_form: "Dạng động từ (V-ing / to V)",
  plural: "Số ít, số nhiều",
  word_order: "Trật tự từ",
  sentence_structure: "Cấu trúc câu",
  pronoun: "Đại từ",
  word_choice: "Chọn từ",
  collocation: "Kết hợp từ (collocation)",
  repetition: "Lặp từ",
  linking: "Từ nối",
  other: "Khác",
};

/** Lessons to study for a recurring problem (slugs of grammar lessons). */
export const LESSONS_FOR_ERROR: Partial<Record<ErrorTag, string[]>> = {
  tense: ["ib-past-simple-continuous", "ib-present-perfect", "r90-past-simple-or-present-perfect"],
  articles: ["ib-articles"],
  prepositions: ["r90-dependent-prepositions", "ib-prepositions"],
  agreement: ["r90-subject-verb-agreement"],
  verb_form: ["ii-gerunds-infinitives"],
  plural: ["ib-countable-uncountable"],
  word_order: ["ii-question-forms", "ib-adverbs-frequency"],
  sentence_structure: ["r90-sentence-errors", "r90-compound-complex-sentences"],
  pronoun: ["ii-relative-clauses"],
  word_choice: ["r90-word-families"],
  repetition: ["r90-paraphrasing"],
  linking: ["ii-linking-words"],
};
