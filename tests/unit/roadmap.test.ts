import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { exerciseHref } from "@/lib/content/exercise-href";
import { getBundle } from "@/lib/content/repository";
import { areaOfQuestions, dayItems, getRoadmap, roadmapDays, roadmapTestSlugs, weekItems } from "@/lib/content/roadmap";
import { commonRules } from "@/lib/ai/marking";
import {
  byArea,
  currentDay,
  outsideSessions,
  spread,
  stepsOf,
  streakOf,
  weakAreas,
  type DayProgress,
} from "@/lib/learning/roadmap-core";

const done = (completedAt: string | null): DayProgress => ({ steps: [], seconds: 0, completedAt });

describe("the 90-day programme", () => {
  it("has 90 days, each with steps and content behind them", () => {
    const days = roadmapDays();
    expect(days.map((d) => d.day)).toEqual(Array.from({ length: 90 }, (_, i) => i + 1));
    for (const d of days) {
      const ids = stepsOf(d).map((s) => s.id);
      expect(ids.length, `day ${d.day}`).toBeGreaterThan(0);
      expect(new Set(ids).size).toBe(ids.length);
      const items = d.vocab ? dayItems(d) : d.review ? weekItems(d.review.weeks) : null;
      if (ids.includes("vocabulary") || ids.includes("revise_words")) expect(items!.words.length).toBeGreaterThan(0);
      if (ids.includes("collocations") || ids.includes("revise_collocations")) {
        expect(items!.collocations.length).toBeGreaterThan(0);
      }
      if (d.quiz) expect(ids).toContain("quiz");
    }
  });

  it("keeps a normal day at 30 minutes, in the planned order", () => {
    const steps = stepsOf(roadmapDays()[0]);
    expect(steps.map((s) => s.id)).toEqual(["review", "grammar", "quiz", "vocabulary", "collocations", "speaking"]);
    expect(steps.reduce((n, s) => n + s.minutes, 0)).toBe(30);
  });

  it("asks the placement and final tests about the same areas, with no shared question", () => {
    const map = getRoadmap();
    const count = (slug: string) => {
      const tags = Object.values(areaOfQuestions(slug));
      return map.areas.map((a) => tags.filter((t) => t === a.tag).length);
    };
    expect(Math.min(...count(map.placement), ...count(map.final))).toBeGreaterThan(0);
    const prompts = (slug: string) => getBundle().exercises.find((e) => e.slug === slug)!.questions.map((q) => q.prompt);
    expect(prompts(map.placement).filter((p) => prompts(map.final).includes(p))).toEqual([]);
  });

  it("has a page for every exercise that can be recommended", () => {
    const inTests = new Set([...getBundle().tests.flatMap((t) => t.parts), ...roadmapTestSlugs()]);
    const lost = getBundle().exercises.filter((e) => !inTests.has(e.slug) && !exerciseHref(e.slug));
    expect(lost.map((e) => e.slug)).toEqual([]);
    expect(exerciseHref("r90-placement")).toBe("/roadmap/placement");
    expect(exerciseHref("r90-w01-assessment")).toBe("/roadmap/7");
  });
});

describe("progress rules", () => {
  it("the current day is the lowest unfinished one", () => {
    expect(currentDay(new Map())).toBe(1);
    expect(currentDay(new Map([[1, done("x")], [2, done(null)], [3, done("x")]]))).toBe(2);
    expect(currentDay(new Map(Array.from({ length: 90 }, (_, i) => [i + 1, done("x")])))).toBeNull();
  });

  it("counts days in a row in Vietnam time and forgives a day still in progress", () => {
    const now = new Date("2026-12-22T03:00:00Z"); // 10:00 on the 22nd in Vietnam
    expect(streakOf([], now)).toBe(0);
    expect(streakOf(["2026-12-21T18:00:00Z"], now)).toBe(1); // 01:00 on the 22nd
    expect(streakOf(["2026-12-21T10:00:00Z", "2026-12-20T10:00:00Z", "2026-12-18T10:00:00Z"], now)).toBe(2);
    expect(streakOf(["2026-12-20T10:00:00Z"], now)).toBe(0);
  });

  it("finds weak areas, weakest first", () => {
    const areas = ["a", "b", "c"].map((tag) => ({ tag, titleVi: tag }));
    const answers = [["1", true], ["2", false], ["3", false], ["4", false], ["5", true]].map(([key, correct]) => ({
      key: key as string,
      correct: correct as boolean,
    }));
    const r = byArea(areas, answers, { 1: "a", 2: "a", 3: "b", 4: "b", 5: "c" });
    expect(r.map((x) => `${x.correct}/${x.total}`)).toEqual(["1/2", "0/2", "1/1"]);
    expect(weakAreas(r).map((x) => x.tag)).toEqual(["b", "a"]);
  });

  it("does not count an exercise twice when it was done inside a study session", () => {
    const sessions = [{ start: "2026-12-22T01:00:00Z", end: "2026-12-22T01:20:00Z" }];
    const rows = ["00:50", "01:10", "01:21", "02:00"].map((t) => ({ at: `2026-12-22T${t}:00Z` }));
    expect(outsideSessions(rows, sessions).map((r) => r.at.slice(11, 16))).toEqual(["00:50", "02:00"]);
  });

  it("spreads a long revision over the whole list", () => {
    expect(spread([1, 2, 3], 5)).toEqual([1, 2, 3]);
    expect(spread([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 5)).toEqual([0, 2, 4, 6, 8]);
  });
});

it("tells the AI marker the level of the prompt", () => {
  expect(commonRules("beginner")).toContain("BEGINNER");
  expect(commonRules("intermediate")).toContain("INTERMEDIATE");
  expect(commonRules("intermediate")).not.toContain("BEGINNER");
});
