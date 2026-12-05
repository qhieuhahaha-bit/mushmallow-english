/**
 * Schemas for learning content. Every lesson, vocabulary item and sample is
 * validated against these before it is rendered or loaded into the database,
 * so the UI never has to guess at the shape of the data.
 */
import { z } from "zod";

/* ------------------------------ Provenance ------------------------------ */

export const reviewStatusSchema = z.enum(["ai_draft", "in_review", "approved", "rejected"]);
export type ReviewStatus = z.infer<typeof reviewStatusSchema>;

export const sourceRefSchema = z.object({
  title: z.string().min(1),
  url: z.url().optional(),
  note: z.string().optional(),
});

export const contentMetaSchema = z.object({
  reviewStatus: reviewStatusSchema,
  author: z.string().min(1),
  sources: z.array(sourceRefSchema).default([]),
});
export type ContentMeta = z.infer<typeof contentMetaSchema>;

/* -------------------------------- Blocks -------------------------------- */

const text = z.string().min(1);

export const headingBlock = z.object({
  type: z.literal("heading"),
  level: z.union([z.literal(2), z.literal(3)]),
  text,
});
export const paragraphBlock = z.object({ type: z.literal("paragraph"), text });
export const listBlock = z.object({
  type: z.literal("list"),
  ordered: z.boolean().default(false),
  items: z.array(text).min(1),
});

export const calloutBlock = z.object({
  type: z.literal("callout"),
  tone: z.enum(["info", "tip", "warning", "remember"]),
  title: z.string().optional(),
  text,
});

/** A sentence pattern such as "S + V(s/es) + O". Parts are joined with "+". */
export const formulaBlock = z.object({
  type: z.literal("formula"),
  title: z.string().optional(),
  rows: z
    .array(
      z.object({
        label: text, // e.g. "Khẳng định (+)"
        parts: z.array(text).min(1),
        note: z.string().optional(),
      }),
    )
    .min(1),
});

export const exampleBlock = z.object({
  type: z.literal("example"),
  en: text,
  vi: text,
  /** Words in `en` to highlight (exact substrings). */
  highlight: z.array(text).default([]),
  /** Breakdown of a complex sentence, part by part. */
  analysis: z.array(z.object({ part: text, role: text, note: z.string().optional() })).default([]),
  comment: z.string().optional(),
});

export const mistakeBlock = z.object({
  type: z.literal("mistake"),
  wrong: text,
  right: text,
  explanation: text,
});

export const tableBlock = z
  .object({
    type: z.literal("table"),
    caption: z.string().optional(),
    headers: z.array(text).min(1),
    rows: z.array(z.array(z.string())).min(1),
  })
  .refine((t) => t.rows.every((r) => r.length === t.headers.length), {
    message: "Every table row must have as many cells as there are headers",
  });

export const videoBlock = z.object({
  type: z.literal("video"),
  provider: z.literal("youtube"),
  videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/, "YouTube video id must be 11 characters"),
  title: text,
  channel: text,
});

export const blockSchema = z.discriminatedUnion("type", [
  headingBlock,
  paragraphBlock,
  listBlock,
  calloutBlock,
  formulaBlock,
  exampleBlock,
  mistakeBlock,
  tableBlock,
  videoBlock,
]);
export type Block = z.infer<typeof blockSchema>;

export const lessonSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  titleEn: text,
  titleVi: text,
  summary: z.string().optional(),
  meta: contentMetaSchema,
  blocks: z.array(blockSchema).min(1),
});
export type Lesson = z.infer<typeof lessonSchema>;

/* ----------------------------- Vocabulary item ----------------------------- */

export const lexicalItemSchema = z.object({
  headword: text,
  type: z.enum(["word", "collocation", "phrasal_verb", "idiom"]),
  ipa: z.object({ uk: text, us: z.string().optional() }),
  pos: text, // e.g. "n", "v", "adj", "phrasal verb"
  meaningVi: text,
  definitionEn: z.string().optional(),
  usageVi: z.string().optional(),
  cefr: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]).optional(),
  examples: z.array(z.object({ en: text, vi: text, analysisVi: z.string().optional() })).min(1),
  collocations: z.array(text).default([]),
  synonyms: z.array(z.object({ text, note: z.string().optional() })).default([]),
  antonyms: z.array(z.object({ text, note: z.string().optional() })).default([]),
  family: z
    .array(
      z.object({
        form: text,
        pos: text,
        ipa: text,
        meaningVi: text,
        exampleEn: z.string().optional(),
        exampleVi: z.string().optional(),
      }),
    )
    .default([]),
  commonMistakes: z.array(z.object({ wrong: text, right: text, explanation: text })).default([]),
  meta: contentMetaSchema,
});
export type LexicalItem = z.infer<typeof lexicalItemSchema>;
