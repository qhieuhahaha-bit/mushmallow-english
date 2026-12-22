/**
 * Checks content files beyond their schema (duplicates across files, links
 * between files, details a schema cannot express) and resolves them into one
 * bundle that the seed script and the site both read. Pure: unit-tested and
 * shared by `npm run content:validate`, `npm run content:seed` and the pages.
 */
import {
  contentFileSchema,
  type Block,
  type ContentMeta,
  type ExerciseFile,
  type LessonFile,
  type LevelCode,
  type TestFile,
  type PromptFile,
  type RoadmapFile,
  type RoadmapWeekFile,
  type UnitsFile,
  type VocabularyFile,
  programOfLevel,
  testSkill,
} from "./schema";

/** The separate questions inside a speaking prompt: its bullet points, or its sentences ending in "?". */
export function promptQuestions(text: string): string[] {
  const bullets = text.split("\n").flatMap((l) => (l.trim().startsWith("•") ? [l.replace("•", "").trim()] : []));
  return bullets.length ? bullets : (text.match(/[^.?!\n]+(?:\.[^.?!\n]+)*\?/g) ?? []).map((q) => q.trim());
}

export interface RawContentFile {
  path: string;
  data: unknown;
}

export interface ContentProblem {
  path: string;
  where: string;
  message: string;
}

export interface Topic {
  slug: string;
  titleEn: string;
  titleVi: string;
  textbookRef?: string;
  position: number;
  /** Unit number in the textbook, for Foundation. */
  unit?: number;
}

type Placed<T> = T & { path: string; resolvedTopic: Topic | null };

export interface ContentBundle {
  units: Map<LevelCode, UnitsFile["units"]>;
  lessons: Placed<LessonFile>[];
  vocabulary: Placed<VocabularyFile>[];
  exercises: Placed<ExerciseFile>[];
  tests: (TestFile & { path: string })[];
  prompts: (PromptFile & { path: string })[];
  /** The 90-day programme; null when content has none. */
  roadmap: (RoadmapFile & { path: string; weeks: (RoadmapWeekFile & { path: string })[] }) | null;
}

function checkBlocks(path: string, blocks: Block[], problems: ContentProblem[]) {
  blocks.forEach((block, i) => {
    if (block.type !== "example") return;
    for (const phrase of block.highlight) {
      if (!block.en.includes(phrase)) {
        problems.push({
          path,
          where: `blocks[${i}].highlight`,
          message: `"${phrase}" không có trong câu ví dụ "${block.en}"`,
        });
      }
    }
    for (const part of block.analysis) {
      if (!block.en.includes(part.part)) {
        problems.push({
          path,
          where: `blocks[${i}].analysis`,
          message: `phần phân tích "${part.part}" không có trong câu ví dụ`,
        });
      }
    }
  });
}

function needsSources(path: string, where: string, meta: ContentMeta, problems: ContentProblem[]) {
  if (meta.reviewStatus === "approved" && meta.sources.length === 0) {
    problems.push({ path, where, message: "nội dung đã duyệt cần ghi nguồn" });
  }
}

export function validateContent(raw: RawContentFile[]): { bundle: ContentBundle; problems: ContentProblem[] } {
  const problems: ContentProblem[] = [];
  const bundle: ContentBundle = { units: new Map(), lessons: [], vocabulary: [], exercises: [], tests: [], prompts: [], roadmap: null };
  const roadmaps: (RoadmapFile & { path: string })[] = [];
  const roadmapWeeks: (RoadmapWeekFile & { path: string })[] = [];
  const parsed: { path: string; file: Exclude<ReturnType<typeof contentFileSchema.parse>, UnitsFile | TestFile | PromptFile | RoadmapFile | RoadmapWeekFile> }[] =
    [];

  // Pass 1: parse everything and collect the unit lists.
  for (const { path, data } of raw) {
    const result = contentFileSchema.safeParse(data);
    if (!result.success) {
      for (const issue of result.error.issues) {
        problems.push({ path, where: issue.path.join(".") || "(file)", message: issue.message });
      }
      continue;
    }
    const file = result.data;
    if (file.kind === "units") {
      if (bundle.units.has(file.level)) {
        problems.push({ path, where: "level", message: `cấp độ ${file.level} đã có file danh sách unit khác` });
        continue;
      }
      const numbers = new Set<number>();
      for (const u of file.units) {
        if (numbers.has(u.number)) problems.push({ path, where: "units", message: `unit ${u.number} bị lặp` });
        numbers.add(u.number);
      }
      bundle.units.set(file.level, file.units);
    } else if (file.kind === "test") {
      needsSources(path, "meta", file.meta, problems);
      bundle.tests.push({ ...file, path });
    } else if (file.kind === "roadmap") {
      needsSources(path, "meta", file.meta, problems);
      roadmaps.push({ ...file, path });
    } else if (file.kind === "roadmap_week") {
      needsSources(path, "meta", file.meta, problems);
      roadmapWeeks.push({ ...file, path });
    } else if (file.kind === "prompt") {
      needsSources(path, "meta", file.meta, problems);
      if (programOfLevel(file.level) !== "ielts") {
        problems.push({ path, where: "level", message: "đề viết và nói hiện chỉ dành cho IELTS" });
      }
      const okTask = file.skill === "writing" ? ["task1", "task2"] : ["part1", "part2", "part3"];
      if (!okTask.includes(file.task)) {
        problems.push({ path, where: "task", message: `${file.skill} chỉ có ${okTask.join(", ")}` });
      }
      if (file.target.min > file.target.max) problems.push({ path, where: "target", message: "min lớn hơn max" });
      if (file.cueCard && file.task !== "part2") problems.push({ path, where: "cueCard", message: "cue card chỉ dùng cho part2" });
      if (file.visual && file.task !== "task1") problems.push({ path, where: "visual", message: "bảng số liệu chỉ dùng cho task1" });
      file.visual?.rows.forEach((r, i) => {
        if (r.length !== file.visual!.headers.length) {
          problems.push({ path, where: `visual.rows[${i}]`, message: "số ô không khớp số cột" });
        }
      });
      bundle.prompts.push({ ...file, path });
    } else {
      parsed.push({ path, file });
    }
  }

  // Pass 2: resolve placement and check cross-file rules.
  const topics = new Map<string, { path: string; titleEn: string }>();
  const lessonSlugs = new Map<string, string>();
  const exerciseSlugs = new Map<string, string>();
  const questionKeys = new Map<string, string>();
  const headwords = new Map<string, string>();

  for (const { path, file } of parsed) {
    let resolvedTopic: Topic | null = null;
    if (file.unit !== undefined) {
      const unit = bundle.units.get(file.level)?.find((u) => u.number === file.unit);
      if (!unit) {
        problems.push({
          path,
          where: "unit",
          message: `không có unit ${file.unit} trong danh sách unit của ${file.level}`,
        });
        continue;
      }
      resolvedTopic = { ...unit, position: unit.number, unit: unit.number };
    } else if (file.topic) {
      resolvedTopic = file.topic;
    }
    if (file.unit !== undefined && file.topic) {
      problems.push({ path, where: "topic", message: "chỉ dùng một trong hai: unit hoặc topic" });
    }
    if (resolvedTopic) {
      const seen = topics.get(resolvedTopic.slug);
      if (seen && seen.titleEn !== resolvedTopic.titleEn) {
        problems.push({
          path,
          where: "topic",
          message: `chủ đề "${resolvedTopic.slug}" có tên khác với file ${seen.path}`,
        });
      } else topics.set(resolvedTopic.slug, { path, titleEn: resolvedTopic.titleEn });
    }

    if (file.kind === "lesson") {
      const dup = lessonSlugs.get(file.slug);
      if (dup) problems.push({ path, where: "slug", message: `slug "${file.slug}" trùng với file ${dup}` });
      else lessonSlugs.set(file.slug, path);
      checkBlocks(path, file.blocks, problems);
      needsSources(path, "meta", file.meta, problems);
      bundle.lessons.push({ ...file, path, resolvedTopic });
    } else if (file.kind === "vocabulary") {
      if (!resolvedTopic) {
        problems.push({ path, where: "unit", message: "file từ vựng cần unit hoặc topic" });
        continue;
      }
      file.items.forEach((item, i) => {
        // A word may appear once per program (Foundation and IELTS each explain it their own way).
        const key = `${programOfLevel(file.level)}|${item.type}|${item.headword.toLowerCase()}|${item.pos}`;
        const dup = headwords.get(key);
        if (dup)
          problems.push({ path, where: `items[${i}]`, message: `"${item.headword}" (${item.pos}) đã có trong ${dup}` });
        else headwords.set(key, path);
        needsSources(path, `items[${i}].meta`, item.meta, problems);
      });
      bundle.vocabulary.push({ ...file, path, resolvedTopic });
    } else {
      const dup = exerciseSlugs.get(file.slug);
      if (dup) problems.push({ path, where: "slug", message: `slug "${file.slug}" trùng với file ${dup}` });
      else exerciseSlugs.set(file.slug, path);
      file.questions.forEach((q, i) => {
        const seen = questionKeys.get(q.key);
        if (seen) problems.push({ path, where: `questions[${i}].key`, message: `mã câu "${q.key}" trùng với ${seen}` });
        else questionKeys.set(q.key, path);
        if (q.type === "sentence_transformation") {
          for (const a of q.answer) {
            if (!a.toLowerCase().startsWith(q.lead.toLowerCase())) {
              problems.push({
                path,
                where: `questions[${i}].answer`,
                message: `đáp án "${a}" không bắt đầu bằng "${q.lead}"`,
              });
            }
          }
        }
        if (q.evidence) {
          const where = `questions[${i}].evidence`;
          const target = file.passage
            ? file.passage.paragraphs.find((p) => p.label === q.evidence!.ref)
            : file.listening?.segments.find((s) => s.id === q.evidence!.ref);
          if (!target) {
            problems.push({ path, where, message: `không có đoạn "${q.evidence.ref}" trong bài đọc / bài nghe` });
          } else if (!target.text.includes(q.evidence.quote)) {
            problems.push({
              path,
              where,
              message: `câu trích "${q.evidence.quote}" không có trong đoạn ${q.evidence.ref}`,
            });
          }
        }
        if (q.type === "odd_pronunciation" && !q.options.every((o) => /\[\[.+\]\]/.test(o))) {
          problems.push({ path, where: `questions[${i}].options`, message: "đánh dấu phần cần so sánh bằng [[ ]]" });
        }
      });
      if (file.study) {
        const notes = [
          ...file.study.vocab.map((v, i) => [`study.vocab[${i}]`, v.example] as const),
          ...file.study.structures.map((st, i) => [`study.structures[${i}]`, st.example] as const),
        ];
        for (const [where, ex] of notes) {
          const target = file.passage
            ? file.passage.paragraphs.find((p) => p.label === ex.ref)
            : file.listening?.segments.find((seg) => seg.id === ex.ref);
          if (!target?.text.includes(ex.quote)) {
            problems.push({ path, where, message: `ví dụ "${ex.quote}" không có trong đoạn ${ex.ref}` });
          }
        }
      }
      if (file.focus === "reading" && !file.passage) {
        problems.push({ path, where: "passage", message: "bài Reading cần có passage" });
      }
      // A real Reading test has 40 questions: 13, 13 and 14.
      const expected = file.part ? (file.part === 3 ? 14 : 13) : null;
      if (file.passage && expected && file.questions.length !== expected) {
        problems.push({
          path,
          where: "questions",
          message: `Passage ${file.part} cần ${expected} câu (đang có ${file.questions.length})`,
        });
      }
      if (file.focus === "listening" && !file.listening) {
        problems.push({ path, where: "listening", message: "bài Listening cần có listening" });
      }
      if (file.passage && file.listening) {
        problems.push({ path, where: "listening", message: "chỉ dùng một trong hai: passage hoặc listening" });
      }
      if (file.passage) {
        const labels = file.passage.paragraphs.map((p) => p.label);
        if (new Set(labels).size !== labels.length) {
          problems.push({ path, where: "passage.paragraphs", message: "nhãn đoạn bị lặp" });
        }
      }
      if (file.listening) {
        const speakers = new Set(file.listening.speakers.map((s) => s.id));
        const ids = new Set<string>();
        file.listening.segments.forEach((seg, i) => {
          if (!speakers.has(seg.speaker)) {
            problems.push({
              path,
              where: `listening.segments[${i}].speaker`,
              message: `không có người nói "${seg.speaker}"`,
            });
          }
          if (ids.has(seg.id))
            problems.push({ path, where: `listening.segments[${i}].id`, message: `mã đoạn "${seg.id}" bị lặp` });
          ids.add(seg.id);
        });
      }
      needsSources(path, "meta", file.meta, problems);
      bundle.exercises.push({ ...file, path, resolvedTopic });
    }
  }

  for (const ex of bundle.exercises) {
    if (ex.lessonSlug && !lessonSlugs.has(ex.lessonSlug)) {
      problems.push({ path: ex.path, where: "lessonSlug", message: `không có bài học "${ex.lessonSlug}"` });
    }
  }
  checkTests(bundle, problems);
  const vocabTopics = new Set(bundle.vocabulary.map((v) => v.resolvedTopic?.slug));
  for (const v of bundle.vocabulary) {
    if (programOfLevel(v.level) !== "ielts") continue;
    for (const item of v.items) {
      if (item.type === "collocation" && !item.pattern) {
        problems.push({ path: v.path, where: item.headword, message: "collocation IELTS cần trường pattern" });
      }
    }
  }
  const promptSlugs = new Set<string>();
  for (const pr of bundle.prompts) {
    if (promptSlugs.has(pr.slug)) problems.push({ path: pr.path, where: "slug", message: `slug "${pr.slug}" đã được dùng` });
    promptSlugs.add(pr.slug);
    for (const t of pr.vocabTopics ?? []) {
      if (!vocabTopics.has(t)) problems.push({ path: pr.path, where: "vocabTopics", message: `không có chủ đề từ vựng "${t}"` });
    }
    if (pr.questionTypes && pr.questionTypes.length !== promptQuestions(pr.text).length) {
      problems.push({ path: pr.path, where: "questionTypes", message: "phải có đúng một dạng cho mỗi câu hỏi" });
    }
  }
  if (roadmaps.length > 1) problems.push({ path: roadmaps[1].path, where: "kind", message: "chỉ có một lộ trình" });
  if (roadmaps[0]) {
    bundle.roadmap = { ...roadmaps[0], weeks: roadmapWeeks.sort((a, b) => a.week - b.week) };
    checkRoadmap(bundle, problems);
  } else if (roadmapWeeks.length) {
    problems.push({ path: roadmapWeeks[0].path, where: "roadmap", message: "tuần học không thuộc lộ trình nào" });
  }
  return { bundle, problems };
}

/** The 90-day programme: days run 1–90 without gaps and everything they point at exists. */
function checkRoadmap(bundle: ContentBundle, problems: ContentProblem[]) {
  const map = bundle.roadmap!;
  const lessons = new Set(bundle.lessons.map((l) => l.slug));
  const exercises = new Map(bundle.exercises.map((e) => [e.slug, e]));
  const speaking = new Set(bundle.prompts.filter((p) => p.skill === "speaking").map((p) => p.slug));
  const tags = new Set(map.areas.map((a) => a.tag));
  const weekNumbers = map.weeks.map((w) => w.week);

  for (const where of ["placement", "final"] as const) {
    const ex = exercises.get(map[where]);
    if (!ex) problems.push({ path: map.path, where, message: `không có bài "${map[where]}"` });
    for (const q of ex?.questions ?? []) {
      if (!q.skillTags.some((t) => tags.has(t))) {
        problems.push({ path: ex!.path, where: q.key, message: "câu hỏi cần gắn với một mảng kiến thức của lộ trình" });
      }
    }
  }
  const inPhases = map.phases.flatMap((p) => p.weeks);
  if (inPhases.length !== weekNumbers.length || inPhases.some((w, i) => w !== weekNumbers[i])) {
    problems.push({ path: map.path, where: "phases", message: "các giai đoạn phải chứa đủ các tuần, đúng thứ tự" });
  }

  let expected = 1;
  for (const week of map.weeks) {
    if (week.roadmap !== map.slug) problems.push({ path: week.path, where: "roadmap", message: `không có lộ trình "${week.roadmap}"` });
    for (const d of week.days) {
      const bad = (where: string, message: string) => problems.push({ path: week.path, where: `ngày ${d.day}, ${where}`, message });
      if (d.day !== expected) bad("day", `cần là ngày ${expected}`);
      expected = d.day + 1;
      for (const l of [d.lesson, ...d.related]) if (l && !lessons.has(l)) bad("lesson", `không có bài học "${l}"`);
      if (d.quiz && !exercises.has(d.quiz)) bad("quiz", `không có bài "${d.quiz}"`);
      if (d.area && !tags.has(d.area)) bad("area", `không có mảng "${d.area}"`);
      for (const p of d.speaking?.prompts ?? []) if (!speaking.has(p)) bad("speaking", `không có đề nói "${p}"`);
      for (const w of d.review?.weeks ?? []) if (!weekNumbers.includes(w)) bad("review", `không có tuần ${w}`);
      if (d.vocab) {
        for (const [group, names] of [
          ["vocabulary", d.vocab.words],
          ["collocation", d.vocab.collocations],
          ["phrasal_verb", d.vocab.phrasalVerbs],
        ] as const) {
          for (const name of names) {
            const found = bundle.vocabulary.some(
              (f) =>
                f.level === d.vocab!.level &&
                f.resolvedTopic?.slug === d.vocab!.topic &&
                f.group === group &&
                f.items.some((i) => i.headword === name),
            );
            if (!found) bad("vocab", `không có "${name}" trong chủ đề ${d.vocab.topic}`);
          }
        }
      }
    }
  }
  if (expected !== 91) problems.push({ path: map.path, where: "days", message: `lộ trình có ${expected - 1} ngày, cần 90` });
}

/** Tests: parts exist, are on the test's level, belong to one test only and suit its type. */
function checkTests(bundle: ContentBundle, problems: ContentProblem[]) {
  const usedBy = new Map<string, string>();
  const slugs = new Set<string>();
  for (const t of bundle.tests) {
    if (slugs.has(t.slug) || bundle.exercises.some((e) => e.slug === t.slug)) {
      problems.push({ path: t.path, where: "slug", message: `slug "${t.slug}" đã được dùng` });
    }
    slugs.add(t.slug);
    const ielts = t.testType.startsWith("ielts_");
    if (ielts !== (programOfLevel(t.level) === "ielts")) {
      problems.push({ path: t.path, where: "testType", message: `loại đề ${t.testType} không hợp với cấp ${t.level}` });
    }
    const skill = testSkill(t.testType);
    let last = 0;
    t.parts.forEach((slug, i) => {
      const where = `parts[${i}]`;
      const ex = bundle.exercises.find((e) => e.slug === slug);
      if (!ex) return problems.push({ path: t.path, where, message: `không có bài "${slug}"` });
      if (ex.level !== t.level) problems.push({ path: t.path, where, message: `"${slug}" thuộc cấp ${ex.level}` });
      if (ex.lessonSlug || ex.resolvedTopic?.unit) {
        problems.push({ path: t.path, where, message: `"${slug}" đang là bài luyện của một bài học hoặc unit` });
      }
      if (skill) {
        const source = skill === "listening" ? ex.listening : ex.passage;
        if (ex.focus !== skill || !source) {
          problems.push({ path: t.path, where, message: `"${slug}" không phải bài ${skill}` });
        }
        const n = skill === "listening" ? ex.listening?.section : ex.part;
        if (!n || n <= last)
          problems.push({ path: t.path, where, message: `"${slug}" cần số phần lớn hơn phần trước` });
        last = n ?? last;
      } else if (t.testType === "ielts_mock" && !ex.listening && !ex.passage) {
        problems.push({ path: t.path, where, message: `"${slug}" cần là bài Listening hoặc Reading` });
      }
      const other = usedBy.get(slug);
      if (other) problems.push({ path: t.path, where, message: `"${slug}" đã nằm trong đề ${other}` });
      usedBy.set(slug, t.slug);
    });
  }
}

export function formatProblems(problems: ContentProblem[]): string {
  return problems.map((p) => `✗ ${p.path} › ${p.where}: ${p.message}`).join("\n");
}

export function countDrafts(bundle: ContentBundle): number {
  return (
    bundle.lessons.filter((l) => l.meta.reviewStatus !== "approved").length +
    bundle.exercises.filter((e) => e.meta.reviewStatus !== "approved").length +
    bundle.vocabulary.reduce((n, f) => n + f.items.filter((i) => i.meta.reviewStatus !== "approved").length, 0)
  );
}
