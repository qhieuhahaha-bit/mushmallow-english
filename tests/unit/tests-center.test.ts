import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { validateContent } from "@/lib/content/validate";
import { allTests, FOUNDATION_TEST_TYPES, testsForLevel } from "@/lib/content/tests";
import { tagLabel } from "@/lib/learning/tag-labels";

const meta = { reviewStatus: "ai_draft", author: "test", sources: [] };

describe("Test Center content", () => {
  it.each(["g6", "g7", "g8", "g9", "g10", "g11", "g12"] as const)(
    "has every periodic test for %s: pronunciation, reading, writing and two listening parts",
    (level) => {
      const tests = testsForLevel(level);
      expect(tests.map((t) => t.testType)).toEqual([...FOUNDATION_TEST_TYPES]);
      for (const t of tests) {
        expect(t.questionCount).toBe(50);
        expect(t.partFiles.filter((e) => e.listening)).toHaveLength(2);
        expect(t.units?.length).toBeGreaterThan(0);
        for (const q of t.partFiles.flatMap((e) => (e.passage || e.listening ? e.questions : [])))
          expect(q.evidence, `${t.slug}: ${q.key} points at the text`).toBeDefined();
        const types = new Set(t.partFiles.flatMap((e) => e.questions.map((q) => q.type)));
        for (const type of ["odd_pronunciation", "odd_stress", "word_form", "sentence_transformation"] as const)
          expect(types.has(type), `${t.slug}: ${type}`).toBe(true);
        expect(t.partFiles.filter((e) => e.passage).length).toBeGreaterThanOrEqual(2);
      }
    },
  );

  it("has an IELTS mini mock with Listening Parts 1–2 and Reading Passage 1", () => {
    const mock = allTests().find((t) => t.testType === "ielts_mock" && t.parts.every((p) => p.startsWith("ib-")));
    expect(mock?.partFiles.map((e) => [e.focus, e.listening?.section ?? e.part])).toEqual([
      ["listening", 1],
      ["listening", 2],
      ["reading", 1],
    ]);
    expect(mock?.questionCount).toBe(33);
    expect(mock?.partFiles.every((e) => (e.study?.vocab.length ?? 0) >= 8)).toBe(true);
  });

  it("uses each exercise in one test only, with unique question keys", () => {
    const parts = allTests().flatMap((t) => t.parts);
    expect(new Set(parts).size).toBe(parts.length);
    const keys = allTests().flatMap((t) => t.partFiles.flatMap((e) => e.questions.map((q) => q.key)));
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("labels every skill tag used in tests in Vietnamese", () => {
    const tags = new Set(
      allTests().flatMap((t) => t.partFiles.flatMap((e) => e.questions.flatMap((q) => q.skillTags))),
    );
    for (const tag of tags) expect(tagLabel(tag), tag).not.toMatch(/^(grammar|vocab|reading|listening|pron|writing):/i);
    // Listening and reading rows of the weakness map stay apart.
    for (const kind of ["mcq", "completion", "paraphrase"]) {
      expect(tagLabel(`listening.${kind}`)).not.toBe(tagLabel(`reading.${kind}`));
    }
  });

  it("rejects IELTS test types on school levels and unit exercises as test parts", () => {
    const ex = (slug: string, unit?: number) => ({
      kind: "exercise",
      level: "g6",
      ...(unit ? { unit } : {}),
      slug,
      title: "T",
      focus: "grammar",
      meta,
      questions: [{ key: `${slug}-1`, type: "mcq", prompt: "x", options: ["a", "b"], answer: "a", explanationVi: "x" }],
    });
    const test = (testType: string, parts: string[]) => ({
      kind: "test",
      level: "g6",
      slug: "t",
      title: "T",
      testType,
      timeLimitMin: 45,
      parts,
      meta,
    });
    const units = { kind: "units", level: "g6", units: [{ number: 1, slug: "u1", titleEn: "U1", titleVi: "U1" }] };
    const base = [
      { path: "units.json", data: units },
      { path: "a.json", data: ex("a") },
      { path: "u.json", data: ex("u", 1) },
    ];
    expect(validateContent([...base, { path: "t.json", data: test("midterm_1", ["a"]) }]).problems).toEqual([]);
    const bad = validateContent([...base, { path: "t.json", data: test("ielts_reading", ["a", "u"]) }]).problems;
    expect(bad.map((p) => p.where)).toEqual(expect.arrayContaining(["testType", "parts[1]"]));
  });
});
