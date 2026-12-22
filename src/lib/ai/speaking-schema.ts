/** Shapes of the Speaking Studio's marking, shared by the server and the pages. */
import { z } from "zod";

/** The four highlight colours: red, orange, blue, purple. */
export const SPEAKING_KINDS = ["grammar", "vocabulary", "unnatural", "improvement"] as const;
export type SpeakingKind = (typeof SPEAKING_KINDS)[number];

/** What went wrong, so mistakes can be counted across sessions. */
export const ERROR_TAGS = [
  "tense",
  "articles",
  "prepositions",
  "agreement",
  "verb_form",
  "plural",
  "word_order",
  "sentence_structure",
  "pronoun",
  "word_choice",
  "collocation",
  "repetition",
  "linking",
  "other",
] as const;
export type ErrorTag = (typeof ERROR_TAGS)[number];

const band = z.number().min(0).max(9);
const vi = z.string().min(1).max(1200);
const en = z.string().min(1).max(800);

const issueSchema = z.object({
  quote: z.string().min(1).max(300).describe("Exact words copied from the learner's text, as short as possible"),
  kind: z
    .enum(SPEAKING_KINDS)
    .describe("grammar = grammar mistake; vocabulary = wrong word or collocation; unnatural = correct but not how people speak; improvement = fine, could score higher"),
  tag: z.enum(ERROR_TAGS),
  explanationVi: vi.describe("In Vietnamese: why this is wrong or weak, and what the rule is"),
  corrected: en.describe("The whole sentence with only this problem fixed, keeping the learner's words"),
  natural: en.describe("How a fluent speaker would say the same idea in conversation"),
  advanced: en.describe("A band 7+ version that still sounds spoken, not academic"),
  example: en.describe("One more example sentence using the corrected pattern"),
});

const vocabularySchema = z.object({
  original: z.string().min(1).max(200).describe("The learner's own words"),
  suggestion: z.string().min(1).max(200),
  ipa: z.string().max(120).describe("British IPA of the suggestion, between slashes"),
  meaningVi: vi,
  explanationVi: vi.describe("In Vietnamese: why it fits this answer better"),
  example: en,
  topic: z.string().max(80),
  usageVi: vi.describe("In Vietnamese: when to use it, formal or informal"),
  cefr: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]),
});

export const speakingStudioModelSchema = z.object({
  bands: z.object({ fluency: band, lexical: band, grammar: band }),
  commentsVi: z.object({ fluency: vi, lexical: vi, grammar: vi }),
  summaryVi: vi,
  strengthsVi: z.array(vi).max(8),
  weaknessesVi: z.array(vi).max(8),
  prioritiesVi: z.array(vi).max(8).describe("What to fix first, most important first"),
  goalsVi: z.array(vi).min(1).max(6).describe("Exactly three concrete goals for the next session"),
  corrected: z.string().min(1).max(20000).describe("The learner's whole text with errors fixed and nothing else changed"),
  issues: z.array(issueSchema).max(25),
  vocabulary: z.array(vocabularySchema).max(12),
});

export const MODEL_BANDS = ["6.0", "6.5", "7.0", "7.5"] as const;
export type ModelBand = (typeof MODEL_BANDS)[number];
const version = z.object({
  answer: z.string().min(1).max(3000),
  changesVi: z.array(vi).min(1).max(6).describe("In Vietnamese: exactly which grammar and vocabulary features changed"),
});
export const modelAnswersSchema = z.object({ "6.0": version, "6.5": version, "7.0": version, "7.5": version });
export type ModelAnswers = z.infer<typeof modelAnswersSchema>;

export const examinerTurnSchema = z.object({
  question: z.string().min(1).max(400).describe("The next thing the examiner says: one short question, spoken English"),
});

export type SpeakingIssue = z.infer<typeof issueSchema> & { start: number; end: number };
export type VocabularyUpgrade = z.infer<typeof vocabularySchema>;

export interface StudioFeedback extends Omit<z.infer<typeof speakingStudioModelSchema>, "issues" | "corrected"> {
  kind: "speaking_studio";
  overall: number;
  issues: SpeakingIssue[];
}

/** Measured from the recording, never guessed. Null where the recogniser gives no timings. */
export interface SpeechMetrics {
  words: number;
  seconds: number;
  wordsPerMinute: number | null;
  /** Silences of a second or more between words. */
  longPauses: number | null;
  longestPauseS: number | null;
}

/** Scores of the audio analysis service, 0–100. They are not IELTS bands. */
export interface PronunciationResult {
  provider: "azure";
  /** How much of the recording was analysed. */
  seconds: number;
  overall: number;
  accuracy: number;
  fluency: number;
  prosody: number | null;
  /** Words the service heard as unclear, worst first. */
  weakWords: { word: string; accuracy: number; error: string; sounds: string[] }[];
}

/** One question and answer of a mock test or an examiner conversation. */
export interface SpeakingTurn {
  part: 1 | 2 | 3;
  question: string;
  answer: string;
  /** What the recogniser heard before the learner edited it. */
  heard?: string;
  audio?: string | null;
}

/** The learner's words as one text; highlights are positions in it. */
export function turnsText(turns: Pick<SpeakingTurn, "answer">[]): string {
  return turns
    .map((t) => t.answer.trim())
    .filter(Boolean)
    .join("\n\n");
}

/** The sentence of `text` around a highlight. */
export function sentenceAt(text: string, start: number, end: number): string {
  let a = start;
  while (a > 0 && !/[.!?\n]/.test(text[a - 1])) a--;
  let b = end;
  if (!/[.!?]/.test(text[b - 1] ?? "")) {
    while (b < text.length && !/[.!?\n]/.test(text[b])) b++;
    if (/[.!?]/.test(text[b] ?? "")) b++;
  }
  return text.slice(a, b).trim();
}
