import { z } from "zod";

export const ISSUE_CATEGORIES = ["grammar", "vocabulary", "spelling", "punctuation", "coherence", "task"] as const;
export type IssueCategory = (typeof ISSUE_CATEGORIES)[number];
export const SEVERITIES = ["error", "suggestion", "style"] as const;

const band = z.number().min(0).max(9);

/** One thing to fix. `quote` must be copied exactly from the learner's text; the server finds its position. */
const issueSchema = z.object({
  quote: z.string().min(1).max(300).describe("Exact words copied from the learner's text, as short as possible"),
  category: z.enum(ISSUE_CATEGORIES),
  severity: z.enum(SEVERITIES),
  explanationVi: z.string().min(1).max(500).describe("Vietnamese explanation of why this is wrong or could be better"),
  fix: z.string().max(300).describe("The corrected wording in English"),
});

const upgradeSchema = z.object({
  original: z.string().min(1).max(200),
  better: z.string().min(1).max(200),
  noteVi: z.string().max(300),
});

/** What the model returns for a Writing answer. */
export const writingModelSchema = z.object({
  bands: z.object({ taskResponse: band, coherence: band, lexical: band, grammar: band }),
  summaryVi: z.string().min(1).max(900).describe("Overall comment in Vietnamese, 2–4 sentences"),
  strengthsVi: z.array(z.string().max(300)).max(4),
  issues: z.array(issueSchema).max(20),
  upgrades: z.array(upgradeSchema).max(6),
  structureVi: z.string().max(700).describe("Comment on layout, paragraphs and argument, in Vietnamese"),
  rewrite: z.string().min(1).max(4000).describe("The learner's own text rewritten with the errors fixed, keeping their ideas"),
});

/** What the model returns for a Speaking answer (a transcript). */
export const speakingModelSchema = z.object({
  bands: z.object({ fluency: band, lexical: band, grammar: band }),
  summaryVi: z.string().min(1).max(900),
  strengthsVi: z.array(z.string().max(300)).max(4),
  issues: z.array(issueSchema).max(15),
  upgrades: z.array(upgradeSchema).max(6),
  improvedAnswer: z.string().min(1).max(3000).describe("A better version of the answer, using the learner's ideas"),
});

export type Issue = z.infer<typeof issueSchema> & { start: number; end: number };
export type Upgrade = z.infer<typeof upgradeSchema>;

export interface WritingFeedback {
  kind: "writing";
  bands: z.infer<typeof writingModelSchema>["bands"];
  overall: number;
  summaryVi: string;
  strengthsVi: string[];
  issues: Issue[];
  upgrades: Upgrade[];
  structureVi: string;
  rewrite: string;
}

export interface SpeakingFeedback {
  kind: "speaking";
  bands: z.infer<typeof speakingModelSchema>["bands"];
  overall: number;
  summaryVi: string;
  strengthsVi: string[];
  issues: Issue[];
  upgrades: Upgrade[];
  improvedAnswer: string;
  /** Pronunciation is not marked from a transcript; the page says so. */
  pronunciation: null;
}

export type Feedback = WritingFeedback | SpeakingFeedback;

/** Average of the band scores, rounded to the nearest half band as IELTS does. */
export function overallBand(bands: Record<string, number>): number {
  const v = Object.values(bands);
  if (!v.length) return 0;
  return Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 2) / 2;
}

const squash = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

/**
 * Finds where each quoted issue sits in the learner's text. The model only
 * quotes; positions are worked out here, so a wrong guess never highlights the
 * wrong words. Quotes that cannot be found are dropped, and overlapping ones
 * are kept in order of position, the first one winning.
 */
export function locateIssues<T extends { quote: string }>(text: string, issues: T[]): (T & { start: number; end: number })[] {
  type Found = T & { start: number; end: number };
  const found: Found[] = [];
  const lower = text.toLowerCase();
  for (const issue of issues) {
    let start = text.indexOf(issue.quote);
    let len = issue.quote.length;
    if (start < 0) {
      start = lower.indexOf(issue.quote.toLowerCase());
    }
    if (start < 0) {
      // Whitespace differences: match word by word.
      const words = squash(issue.quote).split(" ").map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      const m = new RegExp(words.join("\\s+"), "i").exec(text);
      if (m) {
        start = m.index;
        len = m[0].length;
      }
    }
    if (start >= 0) found.push({ ...issue, start, end: start + len });
  }
  found.sort((a, b) => a.start - b.start || b.end - a.end);
  const out: Found[] = [];
  for (const f of found) {
    if (out.length && f.start < out[out.length - 1].end) continue;
    out.push(f);
  }
  return out;
}
