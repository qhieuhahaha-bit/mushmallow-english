/**
 * Turns the validated content bundle into one SQL script of idempotent
 * upserts. Rows are matched by natural keys (slug, headword, question key),
 * so the script can be re-run and works the same on any database.
 */
import { multiSet } from "../../src/lib/content/multi-select";
import { OPTION_IDS, programOfLevel, type ContentMeta, type ExerciseFile, type Question } from "../../src/lib/content/schema";
import type { ContentBundle, Topic } from "../../src/lib/content/validate";

const lit = (v: string | number | null | undefined): string =>
  v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : `'${v.replace(/'/g, "''")}'`;
const json = (v: unknown) => `${lit(JSON.stringify(v))}::jsonb`;
const textArray = (a: string[]) => (a.length ? `array[${a.map(lit).join(", ")}]::text[]` : "'{}'::text[]");
const level = (code: string) => `(select id from public.levels where code = ${lit(code)})`;
const topicId = (slug: string) => `(select id from public.topics where slug = ${lit(slug)})`;
const itemId = (program: string, type: string, headword: string, pos: string) =>
  `(select id from public.lexical_items where program = ${lit(program)} and type = ${lit(type)} and headword = ${lit(headword)} and pos = ${lit(pos)})`;

function topicSql(topic: Topic, levelCode: string): string[] {
  return [
    `insert into public.topics (program_id, slug, title_en, title_vi, textbook_ref, position)
values ((select id from public.programs where code = ${lit(programOfLevel(levelCode as never))}), ${lit(topic.slug)}, ${lit(topic.titleEn)}, ${lit(topic.titleVi)}, ${lit(topic.textbookRef)}, ${topic.position})
on conflict (slug) do update set title_en = excluded.title_en, title_vi = excluded.title_vi, textbook_ref = excluded.textbook_ref, position = excluded.position;`,
    `insert into public.level_topics (level_id, topic_id, position) values (${level(levelCode)}, ${topicId(topic.slug)}, ${topic.position})
on conflict (level_id, topic_id) do update set position = excluded.position;`,
  ];
}

function metaSql(entityType: string, idExpr: string, meta: ContentMeta, levelCode: string): string[] {
  const out = [
    `insert into public.content_meta (entity_type, entity_id, review_status, author, suitable_levels)
values (${lit(entityType)}, ${idExpr}, ${lit(meta.reviewStatus)}, ${lit(meta.author)}, ${textArray([levelCode])})
on conflict (entity_type, entity_id) do update set review_status = excluded.review_status, author = excluded.author,
  suitable_levels = excluded.suitable_levels,
  version = public.content_meta.version + case when public.content_meta.review_status = excluded.review_status then 0 else 1 end;`,
    `delete from public.content_sources where entity_type = ${lit(entityType)} and entity_id = ${idExpr};`,
  ];
  for (const s of meta.sources) {
    out.push(
      `insert into public.sources (title, url, note) values (${lit(s.title)}, ${lit(s.url)}, ${lit(s.note)})
on conflict (title) do update set url = coalesce(excluded.url, public.sources.url);`,
      `insert into public.content_sources (entity_type, entity_id, source_id, note)
values (${lit(entityType)}, ${idExpr}, (select id from public.sources where title = ${lit(s.title)}), ${lit(s.note)}) on conflict do nothing;`,
    );
  }
  return out;
}

/** What goes into questions.stem / options and answer_keys.accepted. */
export function questionRow(q: Question, i: number, ex: Pick<ExerciseFile, "questions" | "map">) {
  switch (q.type) {
    case "mcq":
    case "odd_pronunciation":
    case "odd_stress":
    case "error_identification":
      return {
        stem: { text: q.prompt },
        options: q.options.map((text, i) => ({ id: OPTION_IDS[i], text })),
        accepted: { kind: "choice", value: OPTION_IDS[q.options.indexOf(q.answer)] },
      };
    case "tfng":
    case "ynng": {
      const labels = q.type === "tfng" ? ["TRUE", "FALSE", "NOT GIVEN"] : ["YES", "NO", "NOT GIVEN"];
      return {
        stem: { text: q.prompt },
        options: labels.map((text, i) => ({ id: OPTION_IDS[i], text })),
        accepted: { kind: "choice", value: OPTION_IDS[labels.indexOf(q.answer)] },
      };
    }
    case "matching_headings":
    case "matching_info":
    case "matching_features":
      return {
        stem: { text: q.prompt },
        options: q.options.map((text, i) => ({ id: OPTION_IDS[i], text })),
        accepted: { kind: "choice", value: OPTION_IDS[q.options.indexOf(q.answer)] },
      };
    case "multi_select": {
      // Any correct letter earns the mark once: `before` lists the numbers of the set that come first.
      const { start, size } = multiSet(ex.questions, i)!;
      const set = ex.questions.slice(start, start + size);
      return {
        stem: { text: q.prompt },
        options: q.options.map((text, j) => ({ id: OPTION_IDS[j], text })),
        accepted: {
          kind: "set",
          values: set.map((s) => OPTION_IDS[q.options.indexOf(String(s.answer))]),
          before: ex.questions.slice(start, i).map((s) => s.key),
        },
      };
    }
    case "map_labelling": {
      const letters = ex.map!.markers.map((m) => m.letter);
      return {
        stem: { text: q.prompt },
        options: letters.map((text, j) => ({ id: OPTION_IDS[j], text })),
        accepted: { kind: "choice", value: OPTION_IDS[letters.indexOf(q.answer)] },
      };
    }
    case "gap_fill":
    case "word_form":
    case "sentence_completion":
    case "summary_completion":
    case "short_answer":
    case "form_completion":
      return {
        stem: { text: q.prompt, word: q.word ?? null, wordLimit: q.wordLimit ?? null },
        options: null,
        accepted: { kind: "text", values: q.answer },
      };
    case "sentence_transformation":
      return { stem: { text: q.prompt, lead: q.lead }, options: null, accepted: { kind: "text", values: q.answer } };
    case "sentence_order":
      return {
        stem: { text: q.prompt, fragments: q.prompt.split(" / ").map((f) => f.trim()) },
        options: null,
        accepted: { kind: "text", values: q.answer },
      };
  }
}

export function buildSeedSql(bundle: ContentBundle): string {
  return buildSeedStatements(bundle).join("\n");
}

/** The seed as separate statements, in order, so a caller can send it in batches. */
export function buildSeedStatements(bundle: ContentBundle): string[] {
  const sql: string[] = [];
  const seenTopics = new Set<string>();
  const addTopic = (topic: Topic | null, levelCode: string) => {
    if (!topic) return;
    const key = `${levelCode}|${topic.slug}`;
    if (seenTopics.has(key)) return;
    seenTopics.add(key);
    sql.push(...topicSql(topic, levelCode));
  };

  // Every unit of a grade exists as a topic, even before it has content.
  for (const [levelCode, units] of bundle.units) {
    for (const u of units) addTopic({ ...u, position: u.number, unit: u.number }, levelCode);
  }

  for (const l of bundle.lessons) {
    addTopic(l.resolvedTopic, l.level);
    sql.push(`insert into public.lessons (level_id, topic_id, kind, slug, title_en, title_vi, summary, body, position, est_minutes, tags)
values (${level(l.level)}, ${l.resolvedTopic ? topicId(l.resolvedTopic.slug) : "null"}, ${lit(l.lessonKind)}, ${lit(l.slug)}, ${lit(l.titleEn)}, ${lit(l.titleVi)},
  ${lit(l.summary)}, ${json(l.blocks)}, ${l.position}, ${lit(l.estMinutes)}, ${textArray(l.tags)})
on conflict (slug) do update set level_id = excluded.level_id, topic_id = excluded.topic_id, kind = excluded.kind, title_en = excluded.title_en,
  title_vi = excluded.title_vi, summary = excluded.summary, body = excluded.body, position = excluded.position,
  est_minutes = excluded.est_minutes, tags = excluded.tags;`);
    sql.push(...metaSql("lesson", `(select id from public.lessons where slug = ${lit(l.slug)})`, l.meta, l.level));
  }

  for (const file of bundle.vocabulary) {
    addTopic(file.resolvedTopic, file.level);
    const topic = file.resolvedTopic!;
    const program = programOfLevel(file.level);
    file.items.forEach((item, position) => {
      const id = itemId(program, item.type, item.headword, item.pos);
      sql.push(`insert into public.lexical_items (program, type, headword, pos, ipa_uk, ipa_us, meaning_vi, definition_en, usage_vi, cefr, collocations, common_mistakes)
values (${lit(program)}, ${lit(item.type)}, ${lit(item.headword)}, ${lit(item.pos)}, ${lit(item.ipa.uk)}, ${lit(item.ipa.us)}, ${lit(item.meaningVi)},
  ${lit(item.definitionEn)}, ${lit(item.usageVi)}, ${lit(item.cefr)}, ${textArray(item.collocations)}, ${json(item.commonMistakes)})
on conflict (program, type, headword, pos) do update set ipa_uk = excluded.ipa_uk, ipa_us = excluded.ipa_us, meaning_vi = excluded.meaning_vi,
  definition_en = excluded.definition_en, usage_vi = excluded.usage_vi, cefr = excluded.cefr,
  collocations = excluded.collocations, common_mistakes = excluded.common_mistakes;`);
      sql.push(`delete from public.lexical_examples where item_id = ${id};`);
      item.examples.forEach((ex, i) =>
        sql.push(
          `insert into public.lexical_examples (item_id, en, vi, analysis_vi, position) values (${id}, ${lit(ex.en)}, ${lit(ex.vi)}, ${lit(ex.analysisVi)}, ${i});`,
        ),
      );
      sql.push(`delete from public.lexical_relations where item_id = ${id};`);
      for (const [relation, list] of [
        ["synonym", item.synonyms],
        ["antonym", item.antonyms],
      ] as const) {
        for (const r of list) {
          sql.push(
            `insert into public.lexical_relations (item_id, relation, target_text, note_vi) values (${id}, ${lit(relation)}, ${lit(r.text)}, ${lit(r.note)});`,
          );
        }
      }
      if (item.family.length) {
        sql.push(`insert into public.word_families (program, root, level_id) values (${lit(program)}, ${lit(item.headword)}, ${level(file.level)})
on conflict (program, root) do update set level_id = coalesce(public.word_families.level_id, excluded.level_id);`);
        const fam = `(select id from public.word_families where program = ${lit(program)} and root = ${lit(item.headword)})`;
        sql.push(`delete from public.word_family_members where family_id = ${fam};`);
        item.family.forEach((m, i) =>
          sql.push(`insert into public.word_family_members (family_id, form, pos, ipa, meaning_vi, example_en, example_vi, position)
values (${fam}, ${lit(m.form)}, ${lit(m.pos)}, ${lit(m.ipa)}, ${lit(m.meaningVi)}, ${lit(m.exampleEn)}, ${lit(m.exampleVi)}, ${i});`),
        );
      }
      sql.push(`insert into public.topic_items (topic_id, item_id, level_id, "group", position)
values (${topicId(topic.slug)}, ${id}, ${level(file.level)}, ${lit(file.group)}, ${position})
on conflict (topic_id, item_id, level_id) do update set "group" = excluded."group", position = excluded.position;`);
      sql.push(...metaSql("lexical_item", id, item.meta, file.level));
    });
  }

  for (const ex of bundle.exercises) {
    addTopic(ex.resolvedTopic, ex.level);
    const exId = `(select id from public.exercises where slug = ${lit(ex.slug)})`;
    let passageId = "null";
    let scriptId = "null";
    if (ex.passage) {
      const words = ex.passage.paragraphs.reduce((n, p) => n + p.text.split(/\s+/).filter(Boolean).length, 0);
      sql.push(`insert into public.passages (slug, title, body, word_count, topic_id, level_id)
values (${lit(ex.slug)}, ${lit(ex.passage.title)}, ${json(ex.passage.paragraphs)}, ${words}, ${ex.resolvedTopic ? topicId(ex.resolvedTopic.slug) : "null"}, ${level(ex.level)})
on conflict (slug) do update set title = excluded.title, body = excluded.body, word_count = excluded.word_count,
  topic_id = excluded.topic_id, level_id = excluded.level_id;`);
      passageId = `(select id from public.passages where slug = ${lit(ex.slug)})`;
    }
    if (ex.listening) {
      sql.push(`insert into public.listening_scripts (slug, section_no, speakers, segments)
values (${lit(ex.slug)}, ${ex.listening.section}, ${json(ex.listening.speakers)}, ${json(ex.listening.segments)})
on conflict (slug) do update set section_no = excluded.section_no, speakers = excluded.speakers, segments = excluded.segments;`);
      scriptId = `(select id from public.listening_scripts where slug = ${lit(ex.slug)})`;
    }
    sql.push(`insert into public.exercises (slug, lesson_id, level_id, kind, title, instructions, position, passage_id, listening_script_id)
values (${lit(ex.slug)}, ${ex.lessonSlug ? `(select id from public.lessons where slug = ${lit(ex.lessonSlug)})` : "null"}, ${level(ex.level)},
  'practice', ${lit(ex.title)}, ${lit(ex.instructions)}, ${ex.position}, ${passageId}, ${scriptId})
on conflict (slug) do update set lesson_id = excluded.lesson_id, level_id = excluded.level_id, title = excluded.title,
  instructions = excluded.instructions, position = excluded.position, passage_id = excluded.passage_id,
  listening_script_id = excluded.listening_script_id;`);
    // Questions removed from the file are removed from the exercise.
    sql.push(
      `delete from public.questions where exercise_id = ${exId} and key not in (${ex.questions.map((q) => lit(q.key)).join(", ")});`,
    );
    ex.questions.forEach((q, position) => {
      const row = questionRow(q, position, ex);
      sql.push(`insert into public.questions (key, exercise_id, position, type, stem, options, points, difficulty, skill_tags)
values (${lit(q.key)}, ${exId}, ${position}, ${lit(q.type)}, ${json(row.stem)}, ${row.options ? json(row.options) : "null"}, ${q.points}, ${q.difficulty}, ${textArray(q.skillTags)})
on conflict (key) do update set exercise_id = excluded.exercise_id, section_id = null, position = excluded.position, type = excluded.type,
  stem = excluded.stem, options = excluded.options, points = excluded.points, difficulty = excluded.difficulty, skill_tags = excluded.skill_tags;`);
      sql.push(`insert into public.answer_keys (question_id, accepted, explanation_vi, evidence)
values ((select id from public.questions where key = ${lit(q.key)}), ${json(row.accepted)}, ${lit(q.explanationVi)}, ${q.evidence ? json(q.evidence) : "null"})
on conflict (question_id) do update set accepted = excluded.accepted, explanation_vi = excluded.explanation_vi, evidence = excluded.evidence;`);
    });
    sql.push(...metaSql("exercise", exId, ex.meta, ex.level));
  }
  for (const t of bundle.tests) {
    const program = programOfLevel(t.level);
    sql.push(`insert into public.tests (slug, program_id, level_id, test_type, title, duration_min, blueprint, scoring)
values (${lit(t.slug)}, (select id from public.programs where code = ${lit(program)}), ${level(t.level)}, ${lit(t.testType)},
  ${lit(t.title)}, ${t.timeLimitMin}, ${json({ parts: t.parts, units: t.units ?? [] })}, ${lit(program === "ielts" ? "band" : "scale_10")})
on conflict (slug) do update set program_id = excluded.program_id, level_id = excluded.level_id, test_type = excluded.test_type,
  title = excluded.title, duration_min = excluded.duration_min, blueprint = excluded.blueprint, scoring = excluded.scoring;`);
  }
  for (const pr of bundle.prompts) {
    sql.push(`insert into public.prompts (slug, skill, task, level_id, text, visual, cue_card)
values (${lit(pr.slug)}, ${lit(pr.skill)}, ${lit(pr.task)}, ${level(pr.level)}, ${lit(pr.text)}, ${pr.visual ? json(pr.visual) : "null"}, ${pr.cueCard ? json(pr.cueCard) : "null"})
on conflict (slug) do update set skill = excluded.skill, task = excluded.task, level_id = excluded.level_id, text = excluded.text,
  visual = excluded.visual, cue_card = excluded.cue_card;`);
  }
  return sql;
}
