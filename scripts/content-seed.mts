/**
 * npm run content:seed
 * Upserts everything in content/ into the database, inside one transaction.
 * Safe to run repeatedly: rows are matched by slug / headword.
 *
 * Needs DATABASE_URL: the Postgres connection string of the Supabase project
 * (Project Settings › Database › Connection string › Session pooler).
 * Keep it out of the repository: use .env.local or a CI secret.
 */
import pg from "pg";

import type { ContentMeta, LessonFile, VocabularyFile } from "../src/lib/content/schema";
import { programOfLevel } from "../src/lib/content/schema";
import { formatProblems, validateContent } from "../src/lib/content/validate";
import { loadContentFiles } from "./lib/load-content.mts";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Thiếu DATABASE_URL (chuỗi kết nối Postgres của Supabase).");
  process.exit(1);
}

const { raw, unreadable } = loadContentFiles();
const { files, problems } = validateContent(raw);
if (unreadable.length || problems.length) {
  console.error([...unreadable, formatProblems(problems)].filter(Boolean).join("\n"));
  console.error("Nội dung chưa hợp lệ, không nạp gì vào database.");
  process.exit(1);
}

const local = /@(localhost|127\.0\.0\.1)|host=\/|^postgres(ql)?:\/\/[^@]*\/[^?]*\?host=/.test(url);
const client = new pg.Client({ connectionString: url, ssl: local ? undefined : { rejectUnauthorized: false } });

type Q = (sql: string, params?: unknown[]) => Promise<pg.QueryResult>;

async function levelId(q: Q, code: string): Promise<number> {
  const { rows } = await q("select id from public.levels where code = $1", [code]);
  if (!rows[0]) throw new Error(`Không có cấp độ "${code}" trong bảng levels. Đã chạy migration chưa?`);
  return rows[0].id;
}

async function upsertTopic(q: Q, topic: NonNullable<LessonFile["topic"]>, level: string): Promise<string> {
  const { rows } = await q(
    `insert into public.topics (program_id, slug, title_en, title_vi, textbook_ref, position)
     values ((select id from public.programs where code = $1), $2, $3, $4, $5, $6)
     on conflict (slug) do update set title_en = excluded.title_en, title_vi = excluded.title_vi,
       textbook_ref = excluded.textbook_ref, position = excluded.position
     returning id`,
    [
      programOfLevel(level as never),
      topic.slug,
      topic.titleEn,
      topic.titleVi,
      topic.textbookRef ?? null,
      topic.position,
    ],
  );
  await q(
    `insert into public.level_topics (level_id, topic_id, position) values ($1, $2, $3)
     on conflict (level_id, topic_id) do update set position = excluded.position`,
    [await levelId(q, level), rows[0].id, topic.position],
  );
  return rows[0].id;
}

async function writeMeta(q: Q, entityType: string, entityId: string, meta: ContentMeta, level: string) {
  // An approved item that is re-seeded unchanged keeps its reviewer and date.
  await q(
    `insert into public.content_meta (entity_type, entity_id, review_status, author, suitable_levels)
     values ($1, $2, $3, $4, $5)
     on conflict (entity_type, entity_id) do update set
       review_status = excluded.review_status, author = excluded.author, suitable_levels = excluded.suitable_levels,
       version = public.content_meta.version + case when public.content_meta.review_status = excluded.review_status then 0 else 1 end`,
    [entityType, entityId, meta.reviewStatus, meta.author, [level]],
  );
  await q("delete from public.content_sources where entity_type = $1 and entity_id = $2", [entityType, entityId]);
  for (const source of meta.sources) {
    const { rows } = await q(
      `insert into public.sources (title, url, note) values ($1, $2, $3)
       on conflict (title) do update set url = coalesce(excluded.url, public.sources.url)
       returning id`,
      [source.title, source.url ?? null, source.note ?? null],
    );
    await q(
      "insert into public.content_sources (entity_type, entity_id, source_id, note) values ($1, $2, $3, $4) on conflict do nothing",
      [entityType, entityId, rows[0].id, source.note ?? null],
    );
  }
}

async function seedLesson(q: Q, file: LessonFile) {
  const topicId = file.topic ? await upsertTopic(q, file.topic, file.level) : null;
  const { rows } = await q(
    `insert into public.lessons (level_id, topic_id, kind, slug, title_en, title_vi, summary, body, position, est_minutes, tags)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     on conflict (slug) do update set level_id = excluded.level_id, topic_id = excluded.topic_id, kind = excluded.kind,
       title_en = excluded.title_en, title_vi = excluded.title_vi, summary = excluded.summary, body = excluded.body,
       position = excluded.position, est_minutes = excluded.est_minutes, tags = excluded.tags
     returning id`,
    [
      await levelId(q, file.level),
      topicId,
      file.lessonKind,
      file.slug,
      file.titleEn,
      file.titleVi,
      file.summary ?? null,
      JSON.stringify(file.blocks),
      file.position,
      file.estMinutes ?? null,
      file.tags,
    ],
  );
  await writeMeta(q, "lesson", rows[0].id, file.meta, file.level);
}

async function seedVocabulary(q: Q, file: VocabularyFile) {
  const topicId = await upsertTopic(q, file.topic, file.level);
  const lvl = await levelId(q, file.level);
  for (const [position, item] of file.items.entries()) {
    const { rows } = await q(
      `insert into public.lexical_items (type, headword, pos, ipa_uk, ipa_us, meaning_vi, definition_en, usage_vi, cefr, collocations, common_mistakes)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       on conflict (type, headword, pos) do update set ipa_uk = excluded.ipa_uk, ipa_us = excluded.ipa_us,
         meaning_vi = excluded.meaning_vi, definition_en = excluded.definition_en, usage_vi = excluded.usage_vi,
         cefr = excluded.cefr, collocations = excluded.collocations, common_mistakes = excluded.common_mistakes
       returning id`,
      [
        item.type,
        item.headword,
        item.pos,
        item.ipa.uk,
        item.ipa.us ?? null,
        item.meaningVi,
        item.definitionEn ?? null,
        item.usageVi ?? null,
        item.cefr ?? null,
        item.collocations,
        JSON.stringify(item.commonMistakes),
      ],
    );
    const id: string = rows[0].id;

    await q("delete from public.lexical_examples where item_id = $1", [id]);
    for (const [i, ex] of item.examples.entries()) {
      await q(
        "insert into public.lexical_examples (item_id, en, vi, analysis_vi, position) values ($1, $2, $3, $4, $5)",
        [id, ex.en, ex.vi, ex.analysisVi ?? null, i],
      );
    }

    await q("delete from public.lexical_relations where item_id = $1", [id]);
    for (const [relation, list] of [
      ["synonym", item.synonyms],
      ["antonym", item.antonyms],
    ] as const) {
      for (const r of list) {
        await q(
          "insert into public.lexical_relations (item_id, relation, target_text, note_vi) values ($1, $2, $3, $4)",
          [id, relation, r.text, r.note ?? null],
        );
      }
    }

    if (item.family.length) {
      const fam = await q(
        `insert into public.word_families (root, level_id) values ($1, $2)
         on conflict (root) do update set level_id = coalesce(public.word_families.level_id, excluded.level_id)
         returning id`,
        [item.headword, lvl],
      );
      await q("delete from public.word_family_members where family_id = $1", [fam.rows[0].id]);
      for (const [i, m] of item.family.entries()) {
        await q(
          `insert into public.word_family_members (family_id, form, pos, ipa, meaning_vi, example_en, example_vi, position)
           values ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [fam.rows[0].id, m.form, m.pos, m.ipa, m.meaningVi, m.exampleEn ?? null, m.exampleVi ?? null, i],
        );
      }
    }

    await q(
      `insert into public.topic_items (topic_id, item_id, level_id, "group", position) values ($1, $2, $3, $4, $5)
       on conflict (topic_id, item_id, level_id) do update set "group" = excluded."group", position = excluded.position`,
      [topicId, id, lvl, file.group, position],
    );
    await writeMeta(q, "lexical_item", id, item.meta, file.level);
  }
}

await client.connect();
const q: Q = (sql, params) => client.query(sql, params as unknown[]);
try {
  await q("begin");
  let lessons = 0;
  let items = 0;
  for (const { file } of files) {
    if (file.kind === "lesson") {
      await seedLesson(q, file);
      lessons += 1;
    } else {
      await seedVocabulary(q, file);
      items += file.items.length;
    }
  }
  await q("commit");
  console.log(`Đã nạp ${lessons} bài học và ${items} mục từ vựng từ ${files.length} file.`);
} catch (error) {
  await q("rollback");
  console.error("Nạp dữ liệu thất bại, đã hoàn tác toàn bộ:", (error as Error).message);
  process.exitCode = 1;
} finally {
  await client.end();
}
