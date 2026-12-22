import "server-only";

import { wordAnchor } from "@/lib/anchors";
import { IELTS_LEVELS, IELTS_SKILLS, skillsForLevel } from "@/lib/navigation";
import type { SearchDoc, SearchGroup } from "@/lib/search-engine";

import { IELTS_SKILL_OF_LESSON_KIND } from "./ielts";
import { getBundle, SECTION_OF_GROUP, SECTION_OF_LESSON_KIND } from "./repository";
import type { Block } from "./schema";

/**
 * Every searchable piece of content with the page it lives on. Built from
 * content/ like the pages are, so search never lags behind the database seed.
 * Answers, explanations and listening scripts are left out on purpose.
 */
let cached: SearchDoc[] | null = null;

const SECTION_LABEL: Record<string, string> = {
  vocabulary: "Từ vựng",
  collocations: "Collocation",
  "phrasal-verbs": "Cụm động từ",
  grammar: "Ngữ pháp",
  ipa: "Phát âm IPA",
  "stress-rules": "Trọng âm",
};

function place(level: string) {
  const grade = /^g(\d+)$/.exec(level)?.[1];
  if (grade) return { grade, base: `/foundation/${grade}`, label: `Lớp ${grade}`, ielts: null };
  const ielts = IELTS_LEVELS.find((l) => l.slug === level) ?? null;
  return { grade: null, base: `/ielts/${level}`, label: `IELTS ${ielts?.title ?? level}`, ielts };
}

/** Readable sentences of a lesson, one per entry, for matching and snippets. */
function blockTexts(b: Block): string[] {
  switch (b.type) {
    case "heading":
    case "paragraph":
      return [b.text];
    case "list":
      return b.items;
    case "callout":
      return [b.title ?? "", b.text];
    case "formula":
      return b.rows.map((r) => `${r.label}: ${r.parts.join(" + ")}`);
    case "example":
      return [b.en, b.vi, b.comment ?? ""];
    case "mistake":
      return [b.right, b.explanation];
    case "table":
      return b.rows.map((r) => r.join(" · "));
    case "sounds":
      return b.items.map((i) => `${i.text} ${i.vi ?? ""}`);
    case "minimal_pairs":
      return b.pairs.map(([x, y]) => `${x.text} – ${y.text}`);
    case "video":
      return [b.title];
  }
}

function build(): SearchDoc[] {
  const bundle = getBundle();
  const docs: SearchDoc[] = [];
  const topics = new Set<string>();
  const add = (group: SearchGroup, doc: Omit<SearchDoc, "group">) => docs.push({ group, ...doc });

  for (const file of bundle.vocabulary) {
    const topic = file.resolvedTopic;
    if (!topic) continue;
    const p = place(file.level);
    const section = p.ielts ? "vocabulary" : SECTION_OF_GROUP[file.group];
    const page = `${p.base}/${section}/${topic.slug}`;
    const topicKey = `${file.level}:${topic.slug}`;
    if (!topics.has(page)) {
      topics.add(page);
      add("topic", {
        id: `topic:${page}`,
        title: topic.titleEn,
        subtitle: topic.titleVi,
        hint: `${p.label} · ${SECTION_LABEL[section]}`,
        href: page,
        topic: topicKey,
        keys: [topic.titleEn, topic.titleVi],
        body: [],
      });
    }
    for (const item of file.items) {
      add("word", {
        id: `word:${page}:${item.headword}`,
        title: item.headword,
        subtitle: item.meaningVi,
        hint: `${p.label} · ${SECTION_LABEL[SECTION_OF_GROUP[file.group]]}`,
        href: `${page}#${wordAnchor(item.headword)}`,
        topic: topicKey,
        keys: [item.headword, item.meaningVi],
        related: [...item.family.map((f) => f.form), ...item.synonyms.map((s) => s.text)],
        body: [item.definitionEn ?? "", ...item.examples.flatMap((e) => [e.en, e.vi]), ...item.collocations],
      });
    }
  }

  const hasSkill = (level: string, skill: string) => {
    const l = place(level).ielts;
    return !!l && skillsForLevel(l).some((s) => s.slug === skill);
  };
  const skillTitle = (skill: string) => IELTS_SKILLS.find((s) => s.slug === skill)?.title ?? skill;

  for (const lesson of bundle.lessons) {
    const p = place(lesson.level);
    const section = p.ielts ? IELTS_SKILL_OF_LESSON_KIND[lesson.lessonKind] : SECTION_OF_LESSON_KIND[lesson.lessonKind];
    if (!section || (p.ielts && !hasSkill(lesson.level, section))) continue;
    add("lesson", {
      id: `lesson:${lesson.slug}`,
      title: lesson.titleEn,
      subtitle: lesson.titleVi,
      hint: `${p.label} · ${p.ielts ? skillTitle(section) : SECTION_LABEL[section]}`,
      href: `${p.base}/${section}/${lesson.slug}`,
      topic: lesson.resolvedTopic ? `${lesson.level}:${lesson.resolvedTopic.slug}` : undefined,
      keys: [lesson.titleEn, lesson.titleVi],
      body: [lesson.summary ?? "", ...lesson.blocks.flatMap(blockTexts)],
    });
  }

  const testParts = new Set(bundle.tests.flatMap((t) => t.parts));
  for (const e of bundle.exercises) {
    if (testParts.has(e.slug) || e.lessonSlug) continue;
    const p = place(e.level);
    let href: string;
    let label: string;
    if (p.ielts) {
      if (e.focus !== "reading" && e.focus !== "listening") continue;
      href = `${p.base}/${e.focus}/${e.slug}`;
      label = skillTitle(e.focus);
    } else {
      href = `${p.base}/exercises/${e.slug}`;
      label = "Bài tập";
    }
    add("practice", {
      id: `practice:${e.slug}`,
      title: e.title,
      subtitle: e.resolvedTopic?.titleVi ?? null,
      hint: `${p.label} · ${label}`,
      href,
      topic: e.resolvedTopic ? `${e.level}:${e.resolvedTopic.slug}` : undefined,
      keys: [e.title, e.resolvedTopic?.titleEn ?? "", e.resolvedTopic?.titleVi ?? ""],
      body: [
        ...(e.passage?.paragraphs.map((x) => x.text) ?? []),
        e.listening?.contextVi ?? "",
        ...(e.study?.vocab.map((v) => `${v.term} – ${v.meaningVi}`) ?? []),
      ],
    });
  }

  for (const prompt of bundle.prompts) {
    if (!hasSkill(prompt.level, prompt.skill)) continue;
    const p = place(prompt.level);
    add("prompt", {
      id: `prompt:${prompt.slug}`,
      title: prompt.title,
      subtitle: null,
      hint: `${p.label} · ${skillTitle(prompt.skill)}`,
      href: `${p.base}/${prompt.skill}/${prompt.slug}`,
      keys: [prompt.title],
      body: [prompt.text, ...(prompt.cueCard ?? [])],
    });
  }
  return docs;
}

export function searchDocs(): SearchDoc[] {
  cached ??= build();
  return cached;
}
