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
/** IPA is written between slashes, as in the Cambridge and Oxford dictionaries: /ˈwɔːtə/. */
export const ipaText = z
  .string()
  .regex(/^\/[^/]+\/$/, { message: "IPA phải nằm giữa hai dấu gạch chéo, ví dụ /ˈwɔːtə/" });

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

/** A word or phrase learners can listen to. */
const soundItem = z.object({ text, ipa: ipaText, vi: z.string().optional() });

/** Words to listen to and repeat, e.g. the spellings of one sound. */
export const soundsBlock = z.object({
  type: z.literal("sounds"),
  title: z.string().optional(),
  /** The sound being practised, e.g. "/ɑː/"; shown as the group label. */
  sound: z.string().optional(),
  items: z.array(soundItem).min(1),
});

/** Pairs of words that differ by one sound: cart /kɑːt/ – cut /kʌt/. */
export const minimalPairsBlock = z.object({
  type: z.literal("minimal_pairs"),
  title: z.string().optional(),
  headers: z.tuple([text, text]),
  pairs: z.array(z.tuple([soundItem, soundItem])).min(1),
});

export const blockSchema = z.discriminatedUnion("type", [
  soundsBlock,
  minimalPairsBlock,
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
  ipa: z.object({ uk: ipaText, us: ipaText.optional() }),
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
        ipa: ipaText,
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

/* ------------------------------ Content files ------------------------------ */
// Every JSON file under content/ (except content/samples) is one of these.

export const LEVEL_CODES = [
  "g6",
  "g7",
  "g8",
  "g9",
  "g10",
  "g11",
  "g12",
  "beginner",
  "intermediate",
  "upper-intermediate",
  "advanced",
] as const;
export const levelCodeSchema = z.enum(LEVEL_CODES);
export type LevelCode = z.infer<typeof levelCodeSchema>;

export function programOfLevel(level: LevelCode): "foundation" | "ielts" {
  return level.startsWith("g") ? "foundation" : "ielts";
}

export const LESSON_KINDS = [
  "ipa",
  "grammar",
  "stress_rule",
  "vocabulary",
  "collocation",
  "phrasal_verb",
  "word_family",
  "writing_guide",
  "speaking_guide",
  "reading_skill",
  "listening_skill",
] as const;

const slug = z.string().regex(/^[a-z0-9-]+$/, { message: "slug chỉ gồm chữ thường, số và dấu gạch ngang" });

export const topicRefSchema = z.object({
  slug,
  titleEn: text,
  titleVi: text,
  /** e.g. "Global Success 6 – Unit 1" */
  textbookRef: z.string().optional(),
  position: z.number().int().min(0).default(0),
});

/** Units of a grade, in textbook order. Lessons and word lists point at a unit by number. */
export const unitsFileSchema = z.object({
  kind: z.literal("units"),
  level: levelCodeSchema,
  units: z
    .array(
      z.object({
        number: z.number().int().min(1),
        slug,
        titleEn: text,
        titleVi: text,
        textbookRef: z.string().optional(),
      }),
    )
    .min(1),
});
export type UnitsFile = z.infer<typeof unitsFileSchema>;

/** A file belongs to a unit (Foundation) or carries its own topic (IELTS). */
const placement = {
  unit: z.number().int().min(1).optional(),
  topic: topicRefSchema.optional(),
};

export const lessonFileSchema = lessonSchema.extend({
  kind: z.literal("lesson"),
  level: levelCodeSchema,
  lessonKind: z.enum(LESSON_KINDS),
  ...placement,
  position: z.number().int().min(0).default(0),
  estMinutes: z.number().int().positive().optional(),
  tags: z.array(text).default([]),
});
export type LessonFile = z.infer<typeof lessonFileSchema>;

export const vocabularyFileSchema = z.object({
  kind: z.literal("vocabulary"),
  level: levelCodeSchema,
  ...placement,
  group: z.enum(["vocabulary", "collocation", "phrasal_verb", "idiom"]),
  items: z.array(lexicalItemSchema).min(1),
});
export type VocabularyFile = z.infer<typeof vocabularyFileSchema>;

/* -------------------------------- Exercises -------------------------------- */

/** Ids given to answer options, in order. Shared by the seed and the pages so they always agree. */
export const OPTION_IDS = "abcdefghijkl".split("");

const questionBase = {
  /** Stable id, unique across all content, e.g. "g6-u01-ps-01". */
  key: slug,
  explanationVi: text,
  skillTags: z.array(text).default([]),
  difficulty: z.number().int().min(1).max(4).default(1),
  points: z.number().positive().default(1),
  /** Instruction shown above the first question of a group, e.g. "Questions 1–5: TRUE / FALSE / NOT GIVEN". */
  group: z.string().optional(),
  /** Where the answer is in the passage (paragraph label) or listening script (segment id), and the words that give it. */
  evidence: z.object({ ref: z.string().min(1), quote: text }).optional(),
};

/** Text answers: every accepted wording, compared ignoring case, spacing and final punctuation. */
const accepted = z.union([text, z.array(text).min(1)]).transform((v) => (Array.isArray(v) ? v : [v]));

export const questionSchema = z.discriminatedUnion("type", [
  z
    .object({
      ...questionBase,
      type: z.enum(["mcq", "odd_pronunciation", "odd_stress", "error_identification"]),
      /** For odd_pronunciation, mark the letters to compare with [[ ]]: "c[[a]]t". */
      prompt: z.string().default(""),
      options: z.array(text).min(2).max(5),
      answer: text,
    })
    .refine((q) => q.options.includes(q.answer), {
      message: "đáp án phải là một trong các lựa chọn",
      path: ["answer"],
    }),
  z
    .object({
      ...questionBase,
      type: z.enum(["tfng", "ynng"]),
      /** The statement to judge against the passage. */
      prompt: text,
      answer: z.enum(["TRUE", "FALSE", "NOT GIVEN", "YES", "NO"]),
    })
    .refine((q) => (q.type === "tfng" ? !["YES", "NO"].includes(q.answer) : !["TRUE", "FALSE"].includes(q.answer)), {
      message: "TRUE/FALSE/NOT GIVEN đi với tfng; YES/NO/NOT GIVEN đi với ynng",
      path: ["answer"],
    }),
  z
    .object({
      ...questionBase,
      type: z.enum(["matching_headings", "matching_info", "matching_features"]),
      /** What to match, e.g. "Paragraph B". The options list is the same for the whole group. */
      prompt: text,
      options: z.array(text).min(2).max(12),
      answer: text,
    })
    .refine((q) => q.options.includes(q.answer), {
      message: "đáp án phải là một trong các lựa chọn",
      path: ["answer"],
    }),
  z
    .object({
      ...questionBase,
      /**
       * One answer of a "Choose TWO letters" set: write one question per number,
       * one after another, with the same prompt and options (see multi-select.ts).
       */
      type: z.literal("multi_select"),
      prompt: text,
      options: z.array(text).min(4).max(8),
      answer: text,
    })
    .refine((q) => q.options.includes(q.answer), {
      message: "đáp án phải là một trong các lựa chọn",
      path: ["answer"],
    }),
  z.object({
    ...questionBase,
    /** A place to find on the exercise's `map`; the answer is a letter printed there. */
    type: z.literal("map_labelling"),
    prompt: text,
    answer: z.string().regex(/^[A-L]$/, { message: "đáp án là một chữ cái trên bản đồ" }),
  }),
  z.object({
    ...questionBase,
    type: z.enum([
      "gap_fill",
      "word_form",
      "sentence_completion",
      "summary_completion",
      "short_answer",
      "form_completion",
    ]),
    /** Use ___ for the gap. word_form puts the root word in `word`. */
    prompt: text.refine((t) => t.includes("___"), { message: "câu hỏi cần có chỗ trống ___" }),
    word: z.string().optional(),
    /** IELTS word limit, e.g. "NO MORE THAN TWO WORDS AND/OR A NUMBER". */
    wordLimit: z.string().optional(),
    answer: accepted,
  }),
  z.object({
    ...questionBase,
    type: z.literal("sentence_transformation"),
    prompt: text,
    /** The given start of the new sentence. Accepted answers are full sentences that begin with it. */
    lead: text,
    answer: accepted,
  }),
  z.object({
    ...questionBase,
    type: z.literal("sentence_order"),
    /** Fragments separated by " / ". */
    prompt: text.refine((t) => t.includes(" / "), { message: "các cụm từ cách nhau bởi ' / '" }),
    answer: accepted,
  }),
]);
export type Question = z.infer<typeof questionSchema>;

export const EXERCISE_FOCUS = [
  "grammar",
  "vocabulary",
  "pronunciation",
  "stress",
  "word_form",
  "mixed",
  "reading",
  "listening",
] as const;

/** A reading passage. Paragraphs carry a letter so questions and evidence can point at them. */
export const passageSchema = z.object({
  title: text,
  /** Short Vietnamese note on what the text is about, shown before reading. */
  introVi: z.string().optional(),
  paragraphs: z
    .array(z.object({ label: z.string().regex(/^[A-Z]$/, { message: "nhãn đoạn là một chữ in hoa: A, B, C…" }), text }))
    .min(1),
});
export type Passage = z.infer<typeof passageSchema>;

/** A listening script read aloud by the browser, one segment per turn. */
export const listeningSchema = z.object({
  section: z.number().int().min(1).max(4),
  /** Vietnamese description of the situation, as in the recording's introduction. */
  contextVi: text,
  speakers: z
    .array(
      z.object({
        id: slug,
        name: text,
        gender: z.enum(["female", "male"]),
        accent: z.enum(["en-GB", "en-US", "en-AU"]).default("en-GB"),
      }),
    )
    .min(1),
  segments: z.array(z.object({ id: slug, speaker: slug, text })).min(1),
});
export type Listening = z.infer<typeof listeningSchema>;

/** The map or plan of a labelling task. Units: the drawing is 100 wide and `height` high. */
export const mapSchema = z.object({
  title: text,
  /** What is printed on the map, for screen readers. Must not say which letter is which place. */
  description: text,
  height: z.number().min(30).max(100),
  north: z.boolean().default(true),
  lines: z
    .array(
      z.object({
        kind: z.enum(["road", "path", "river"]),
        width: z.number().positive().default(4),
        points: z.array(z.tuple([z.number(), z.number()])).min(2),
      }),
    )
    .default([]),
  areas: z
    .array(
      z.object({
        kind: z.enum(["building", "green", "water", "paved"]),
        x: z.number(),
        y: z.number(),
        w: z.number().positive(),
        h: z.number().positive(),
      }),
    )
    .default([]),
  /** Printed names; "\n" starts a new line. */
  labels: z.array(z.object({ text, x: z.number(), y: z.number() })).default([]),
  /** The lettered places to choose from, in order A, B, C… `x`, `y` is the centre. */
  markers: z
    .array(
      z.object({
        letter: z.string().regex(/^[A-L]$/),
        x: z.number(),
        y: z.number(),
        w: z.number().positive().default(9),
        h: z.number().positive().default(7),
      }),
    )
    .min(5)
    .max(12),
});
export type MapFigure = z.infer<typeof mapSchema>;

/** Where an example sits in the text: a paragraph letter or a listening segment id, and the exact words. */
const quoteRef = z.object({ ref: z.string(), quote: text });

/**
 * Words and sentence patterns worth learning from an IELTS text, shown after
 * the questions. Examples quote the text itself so learners can find them.
 */
export const studyNotesSchema = z.object({
  vocab: z
    .array(
      z.object({
        term: text,
        pos: z.string().optional(),
        ipa: z.string().optional(),
        meaningVi: text,
        /** How it is used, a collocation, or a trap. */
        noteVi: z.string().optional(),
        example: quoteRef,
      }),
    )
    .default([]),
  structures: z
    .array(
      z.object({
        /** The pattern, e.g. "used to + V (bare)". */
        pattern: text,
        explanationVi: text,
        example: quoteRef,
        /** Another sentence of our own using the pattern. */
        moreEn: z.string().optional(),
        /** A common mistake with this pattern. */
        mistakeVi: z.string().optional(),
      }),
    )
    .default([]),
});
export type StudyNotes = z.infer<typeof studyNotesSchema>;

export const exerciseFileSchema = z.object({
  kind: z.literal("exercise"),
  level: levelCodeSchema,
  ...placement,
  slug,
  title: text,
  focus: z.enum(EXERCISE_FOCUS),
  /** The lesson this practises; finishing it updates that lesson's progress. */
  lessonSlug: slug.optional(),
  instructions: z.string().optional(),
  position: z.number().int().min(0).default(0),
  /** Suggested time in minutes; the page shows a countdown. */
  timeLimitMin: z.number().int().positive().optional(),
  /** IELTS reading: which passage of the test this practises (1–3). Listening uses listening.section. */
  part: z.number().int().min(1).max(4).optional(),
  passage: passageSchema.optional(),
  listening: listeningSchema.optional(),
  /** Map or plan for the map_labelling questions. */
  map: mapSchema.optional(),
  /** Vocabulary and structures from the passage or script (IELTS skills). */
  study: studyNotesSchema.optional(),
  meta: contentMetaSchema,
  questions: z.array(questionSchema).min(1),
});
export type ExerciseFile = z.infer<typeof exerciseFileSchema>;

export const TEST_TYPES = [
  "midterm_1",
  "final_1",
  "midterm_2",
  "final_2",
  "comprehensive",
  "ielts_listening",
  "ielts_reading",
  "ielts_mock",
] as const;
export type TestType = (typeof TEST_TYPES)[number];

/** The skill of a single-skill IELTS test, whose parts are numbered Part 1–4 / Passage 1–3. */
export function testSkill(type: TestType): "listening" | "reading" | null {
  return type === "ielts_listening" ? "listening" : type === "ielts_reading" ? "reading" : null;
}

/**
 * A test taken in one sitting with one timer: a Foundation periodic test
 * (sections of a grade's content) or an IELTS test (Listening parts, Reading
 * passages, or a mini mock with both). Each part is an exercise file; parts of
 * a test are not listed again as practice.
 */
export const testFileSchema = z.object({
  kind: z.literal("test"),
  level: levelCodeSchema,
  slug,
  title: text,
  testType: z.enum(TEST_TYPES),
  position: z.number().int().min(0).default(0),
  instructions: z.string().optional(),
  timeLimitMin: z.number().int().positive(),
  /** Foundation: the textbook units the test covers. */
  units: z.array(z.number().int().positive()).optional(),
  parts: z.array(slug).min(1).max(12),
  meta: contentMetaSchema,
});
export type TestFile = z.infer<typeof testFileSchema>;

/**
 * What a Writing task 1 shows: data (a table, or drawn as a line, bar or pie
 * chart: the first column names the points, each other column is a series, or
 * for a pie chart one pie), the stages of a process, or two maps of a place.
 */
export const promptVisualSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.enum(["table", "line", "bar", "pie"]),
    caption: text,
    /** What the numbers of a chart measure, written on its axis. */
    unit: text.optional(),
    headers: z.array(text).min(2),
    rows: z.array(z.array(text).min(2)).min(1),
  }),
  z.object({ type: z.literal("process"), caption: text, steps: z.array(text).min(5).max(12) }),
  z.object({
    type: z.literal("maps"),
    caption: text,
    maps: z.array(mapSchema.omit({ markers: true })).length(2),
  }),
]);
export type PromptVisual = z.infer<typeof promptVisualSchema>;

/**
 * An IELTS Writing or Speaking prompt the learner answers and the AI marks.
 * Writing task 1 may carry a table of data; speaking part 2 a cue card.
 */
export const promptFileSchema = z.object({
  kind: z.literal("prompt"),
  level: levelCodeSchema,
  slug,
  skill: z.enum(["writing", "speaking"]),
  /** "task1", "task2" for writing; "part1", "part2", "part3" for speaking. */
  task: z.enum(["task1", "task2", "part1", "part2", "part3"]),
  title: text,
  position: z.number().int().min(0).default(0),
  /** The question as the learner reads it. */
  text,
  /** Writing task 1: what the learner describes. */
  visual: promptVisualSchema.optional(),
  /** Speaking part 2: "You should say" points. */
  cueCard: z.array(text).optional(),
  /** Suggested length: words for writing, seconds for speaking. */
  target: z.object({ min: z.number().int().positive(), max: z.number().int().positive() }),
  timeLimitMin: z.number().int().positive().optional(),
  meta: contentMetaSchema,
});
export type PromptFile = z.infer<typeof promptFileSchema>;

/**
 * A full IELTS mock: one Listening and one Reading test, both Writing tasks and
 * the three Speaking parts, each named by its slug.
 */
export const mockFileSchema = z.object({
  kind: z.literal("mock"),
  level: levelCodeSchema,
  slug,
  title: text,
  position: z.number().int().min(0).default(0),
  listening: slug,
  reading: slug,
  writing: z.tuple([slug, slug]),
  speaking: z.tuple([slug, slug, slug]),
  meta: contentMetaSchema,
});
export type MockFile = z.infer<typeof mockFileSchema>;

export const contentFileSchema = z.discriminatedUnion("kind", [
  unitsFileSchema,
  lessonFileSchema,
  vocabularyFileSchema,
  exerciseFileSchema,
  testFileSchema,
  promptFileSchema,
  mockFileSchema,
]);
export type ContentFile = z.infer<typeof contentFileSchema>;
