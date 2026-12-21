import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { ieltsLessons, ieltsPractice, ieltsSkillCount, ieltsTests, ieltsTopics, partNumber } from "@/lib/content/ielts";
import { getBundle, toPublicQuestion } from "@/lib/content/repository";
import { questionSchema } from "@/lib/content/schema";
import { validateContent } from "@/lib/content/validate";
import { formatInterval, schedule } from "@/lib/learning/srs";

const meta = { reviewStatus: "ai_draft", author: "test", sources: [] };

function readingFile(questions: unknown[]) {
  return {
    kind: "exercise",
    level: "beginner",
    slug: "t-reading",
    title: "T",
    focus: "reading",
    meta,
    passage: { title: "P", paragraphs: [{ label: "A", text: "Cats sleep a lot. Dogs bark." }] },
    questions,
  };
}

describe("IELTS content", () => {
  it("finds the Beginner sample content by skill", () => {
    expect(ieltsPractice("beginner", "reading").length).toBeGreaterThan(0);
    expect(ieltsPractice("beginner", "listening").length).toBeGreaterThan(0);
    expect(ieltsLessons("beginner", "grammar").length).toBeGreaterThan(0);
    expect(ieltsTopics("beginner").map((t) => t.topic.slug)).toContain("ielts-environment");
    expect(ieltsSkillCount("advanced", "reading")).toBeGreaterThan(0);
  });

  it("never sends answers, explanations or evidence to the browser", () => {
    for (const e of getBundle().exercises.filter((x) => x.passage || x.listening)) {
      for (const q of e.questions) {
        const pub = JSON.stringify(toPublicQuestion(q));
        expect(pub).not.toContain("explanation");
        expect(pub).not.toContain("evidence");
        // Check field names, not text: an option may itself be the word "answer".
        expect(Object.keys(toPublicQuestion(q))).not.toContain("answer");
      }
    }
  });

  it("gives TRUE/FALSE/NOT GIVEN questions fixed options", () => {
    const q = questionSchema.parse({
      key: "k-1",
      type: "tfng",
      prompt: "Cats sleep.",
      answer: "TRUE",
      explanationVi: "x",
    });
    const pub = toPublicQuestion(q);
    expect("options" in pub && pub.options.map((o) => o.text)).toEqual(["TRUE", "FALSE", "NOT GIVEN"]);
    expect(
      questionSchema.safeParse({ key: "k-2", type: "tfng", prompt: "x", answer: "YES", explanationVi: "x" }).success,
    ).toBe(false);
  });

  it("checks that evidence points at real text", () => {
    const base = { type: "tfng", prompt: "Cats sleep.", answer: "TRUE", explanationVi: "x" };
    const ok = validateContent([
      {
        path: "ok.json",
        data: readingFile([{ ...base, key: "k-1", evidence: { ref: "A", quote: "Cats sleep a lot." } }]),
      },
    ]);
    expect(ok.problems).toEqual([]);
    const bad = validateContent([
      {
        path: "bad.json",
        data: readingFile([
          { ...base, key: "k-1", evidence: { ref: "B", quote: "Cats" } },
          { ...base, key: "k-2", evidence: { ref: "A", quote: "Birds sing." } },
        ]),
      },
    ]);
    expect(bad.problems.map((p) => p.where)).toEqual(["questions[0].evidence", "questions[1].evidence"]);
  });

  it("needs a passage for reading and known speakers for listening", () => {
    const noPassage = {
      ...readingFile([]),
      passage: undefined,
      questions: [{ key: "k-1", type: "tfng", prompt: "x", answer: "TRUE", explanationVi: "x" }],
    };
    expect(validateContent([{ path: "a.json", data: noPassage }]).problems[0]?.where).toBe("passage");

    const listening = {
      kind: "exercise",
      level: "beginner",
      slug: "t-listen",
      title: "T",
      focus: "listening",
      meta,
      listening: {
        section: 1,
        contextVi: "x",
        speakers: [{ id: "a", name: "A", gender: "female" }],
        segments: [{ id: "s1", speaker: "b", text: "Hello." }],
      },
      questions: [{ key: "k-1", type: "short_answer", prompt: "___", answer: "hello", explanationVi: "x" }],
    };
    expect(validateContent([{ path: "l.json", data: listening }]).problems.map((p) => p.where)).toEqual([
      "listening.segments[0].speaker",
    ]);
  });
});

describe("IELTS study notes", () => {
  it("every Beginner reading and listening set has vocabulary and structures", () => {
    const sets = getBundle().exercises.filter((e) => e.level === "beginner" && (e.passage || e.listening));
    for (const e of sets) {
      expect(e.study?.vocab.length, e.slug).toBeGreaterThan(0);
      expect(e.study?.structures.length, e.slug).toBeGreaterThan(0);
    }
  });

  it("checks that examples are quoted from the text", () => {
    const file = {
      ...readingFile([{ key: "k-1", type: "tfng", prompt: "x", answer: "TRUE", explanationVi: "x" }]),
      study: {
        vocab: [{ term: "bark", meaningVi: "sủa", example: { ref: "A", quote: "Dogs bark." } }],
        structures: [{ pattern: "x", explanationVi: "x", example: { ref: "A", quote: "Birds sing." } }],
      },
    };
    expect(validateContent([{ path: "s.json", data: file }]).problems.map((p) => p.where)).toEqual([
      "study.structures[0]",
    ]);
  });
});

describe("IELTS full tests", () => {
  it("has a 40-question Listening test in 4 parts and a Reading test in 3 passages", () => {
    for (const [skill, parts] of [
      ["listening", [1, 2, 3, 4]],
      ["reading", [1, 2, 3]],
    ] as const) {
      const [test] = ieltsTests("beginner", skill);
      expect(test.partFiles.map(partNumber)).toEqual(parts);
      expect(test.partFiles.reduce((n, e) => n + e.questions.length, 0)).toBe(40);
      // Parts of a test are not listed again as single-part practice.
      const single = ieltsPractice("beginner", skill).map((e) => e.slug);
      expect(single.some((s) => test.parts.includes(s))).toBe(false);
    }
  });

  it("has single-part practice for every Listening part and Reading passage", () => {
    const parts = (skill: "listening" | "reading") =>
      [...new Set(ieltsPractice("beginner", skill).map(partNumber))].sort();
    expect(parts("listening")).toEqual([1, 2, 3, 4]);
    expect(parts("reading")).toEqual([1, 2, 3]);
  });

  it("checks that a test's parts exist, match its skill and come in order", () => {
    const part = (slug: string, section: number) => ({
      kind: "exercise",
      level: "beginner",
      slug,
      title: "T",
      focus: "listening",
      meta,
      listening: {
        section,
        contextVi: "x",
        speakers: [{ id: "a", name: "A", gender: "female" }],
        segments: [{ id: "s1", speaker: "a", text: "Hello." }],
      },
      questions: [{ key: `${slug}-1`, type: "short_answer", prompt: "___", answer: "hello", explanationVi: "x" }],
    });
    const test = (parts: string[]) => ({
      kind: "test",
      level: "beginner",
      slug: "t-test",
      title: "Test",
      testType: "ielts_listening",
      position: 1,
      timeLimitMin: 30,
      parts,
      meta,
    });
    const files = [
      { path: "p1.json", data: part("p1", 1) },
      { path: "p2.json", data: part("p2", 2) },
    ];
    expect(validateContent([...files, { path: "t.json", data: test(["p1", "p2"]) }]).problems).toEqual([]);
    const wrong = validateContent([...files, { path: "t.json", data: test(["p2", "p1", "nope"]) }]).problems;
    expect(wrong.map((p) => p.where)).toEqual(["parts[1]", "parts[2]"]);
  });
});

describe("flashcard scheduling (FSRS)", () => {
  const now = new Date("2026-12-01T08:00:00Z");

  it("schedules a new card soon after 'again' and later after 'easy'", () => {
    const again = schedule(null, 1, now);
    const easy = schedule(null, 4, now);
    expect(again.reps).toBe(1);
    expect(again.stateBefore).toBe(0);
    expect(new Date(easy.due).getTime()).toBeGreaterThan(new Date(again.due).getTime());
  });

  it("keeps growing the interval while the learner remembers", () => {
    let card = schedule(null, 3, now);
    let at = now;
    const gaps: number[] = [];
    for (let i = 0; i < 4; i++) {
      at = new Date(card.due);
      const next = schedule(card, 3, at);
      gaps.push(new Date(next.due).getTime() - at.getTime());
      card = next;
    }
    expect(gaps[3]).toBeGreaterThan(gaps[1]);
    expect(card.lapses).toBe(0);
  });

  it("counts a lapse when a learned card is forgotten", () => {
    let card = schedule(null, 4, now);
    card = schedule(card, 1, new Date(card.due));
    expect(card.lapses).toBe(1);
  });

  it("formats the time until the next review in Vietnamese", () => {
    expect(formatInterval("2026-12-01T08:10:00Z", now)).toBe("10 phút nữa");
    expect(formatInterval("2026-12-04T08:00:00Z", now)).toBe("3 ngày nữa");
  });
});
