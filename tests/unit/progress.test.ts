import { describe, expect, it } from "vitest";

import { reviewBuckets } from "@/lib/learning/notebook-core";
import { addDays, byWeek, mondayOf, tagChanges, totals, type DayRow } from "@/lib/learning/progress-core";

const row = (day: string, p: Partial<DayRow> = {}): DayRow => ({
  day,
  seconds: 0,
  lessons: 0,
  newWords: 0,
  newCollocations: 0,
  reviews: 0,
  recallTotal: 0,
  recallOk: 0,
  attempts: 0,
  scoreAvg: null,
  grammarTotal: 0,
  grammarOk: 0,
  speaking: 0,
  speakingBand: null,
  ...p,
});

describe("progress totals", () => {
  it("shows nothing instead of zero when there was no activity to score", () => {
    expect(totals([])).toMatchObject({ minutes: 0, score: null, grammar: null, retention: null, band: null, activeDays: 0 });
  });
  it("weights the average score by attempts", () => {
    const t = totals([row("2026-12-21", { attempts: 3, scoreAvg: 8, seconds: 600 }), row("2026-12-22", { attempts: 1, scoreAvg: 4, recallTotal: 4, recallOk: 3 })]);
    expect(t).toMatchObject({ score: 7, attempts: 4, minutes: 10, retention: 75, activeDays: 2 });
  });
  it("starts weeks on Monday, across a year end", () => {
    expect(mondayOf("2027-01-01")).toBe("2026-12-28");
    expect(mondayOf("2026-12-27")).toBe("2026-12-21");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    const weeks = byWeek([row("2026-12-20", { lessons: 1 }), row("2026-12-21", { lessons: 2 })], "2026-12-22", 2);
    expect(weeks.map((w) => [w.from, w.totals.lessons])).toEqual([["2026-12-14", 1], ["2026-12-21", 2]]);
  });
  it("compares topics only with enough answers on both sides", () => {
    const now = [
      { tag: "a", answered: 10, correct: 8 },
      { tag: "b", answered: 5, correct: 1 },
      { tag: "c", answered: 4, correct: 4 },
    ];
    expect(tagChanges(now, [{ tag: "a", answered: 10, correct: 5 }, { tag: "b", answered: 2, correct: 0 }])).toEqual([
      { tag: "b", answered: 5, accuracy: 20, change: null },
      { tag: "a", answered: 10, accuracy: 80, change: 30 },
    ]);
  });
});

describe("review center", () => {
  it("sorts cards by Vietnam's calendar day", () => {
    const srs = { state: 2, stability: 5, difficulty: 5, lapses: 0, reps: 3 };
    const now = new Date("2026-12-22T03:00:00Z"); // 10:00 in Vietnam
    const cards = [
      { id: "today", due: "2026-12-21T18:00:00Z", srs }, // 01:00 on the 22nd
      { id: "overdue", due: "2026-12-21T16:00:00Z", srs: { ...srs, lapses: 2 } },
      { id: "later", due: "2026-12-22T09:00:00Z", srs: { ...srs, stability: 40 } },
      { id: "new", due: "2026-12-22T02:00:00Z", srs: { ...srs, reps: 0, state: 0, difficulty: 9 } },
    ];
    const b = reviewBuckets(cards, now);
    const ids = (l: typeof cards) => l.map((c) => c.id);
    expect(ids(b.today)).toEqual(["today", "new"]);
    expect(ids(b.overdue)).toEqual(["overdue"]);
    expect(ids(b.difficult)).toEqual(["overdue"]);
    expect(ids(b.mastered)).toEqual(["later"]);
  });
});
