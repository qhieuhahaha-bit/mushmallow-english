import { describe, expect, it } from "vitest";

import { UNIT_OUTLINE } from "@/data/outline";
import { addDays, toDayKey } from "@/lib/day";
import { addCards, countDue, countKnown, countStreak, nextStep, parseProgress, stageProgress } from "@/lib/progress";
import { STAGES } from "@/data/levels";

const card = (wordId: string, due: string, intervalDays: number) => ({
  wordId,
  due,
  intervalDays,
  ease: 2.5,
  repetitions: 1,
  lapses: 0,
});

describe("days", () => {
  it("uses the local date and crosses month and year ends", () => {
    expect(toDayKey(new Date(2026, 0, 5, 0, 30))).toBe("2026-01-05");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
  });
});

describe("countStreak", () => {
  it("counts back from today", () =>
    expect(countStreak(["2026-12-20", "2026-12-21", "2026-12-22"], "2026-12-22")).toBe(3));
  it("survives a day that is not over yet", () =>
    expect(countStreak(["2026-12-20", "2026-12-21"], "2026-12-22")).toBe(2));
  it("resets after a missed day", () => expect(countStreak(["2026-12-19", "2026-12-20"], "2026-12-22")).toBe(0));
});

describe("progress", () => {
  it("repairs damaged data", () => {
    const state = parseProgress({ foundation: ["pinyin", "nope"], cards: { a: null, b: { due: 3 } }, activeDays: "x" });
    expect(state).toMatchObject({ foundation: ["pinyin"], cards: {}, activeDays: [], lastPath: null });
    expect(parseProgress("junk").units).toEqual({});
  });

  it("counts due, known and studied words", () => {
    const state = parseProgress({
      cards: {
        "hsk1-a": card("hsk1-a", "2026-12-22", 1),
        "hsk1-b": card("hsk1-b", "2027-01-30", 40),
        "hsk2-c": card("hsk2-c", "2026-12-23", 21),
      },
    });
    expect(countDue(state, "2026-12-22")).toBe(1);
    expect(countKnown(state)).toBe(2);
    expect(stageProgress(state, STAGES[1]!)).toEqual({ done: 2, total: 300, unit: "từ" });
  });

  it("continues the open lesson, then the one after it, then the first unfinished one", () => {
    const next = (saved: unknown) => nextStep(parseProgress(saved), UNIT_OUTLINE).href;
    const tabs = { lastTab: "words", completedTabs: ["words", "writing", "grammar", "practice"], bestScore: 90 };
    expect(next(undefined)).toBe("/nhap-mon/thanh-dieu");
    expect(next({ lastPath: "/nhap-mon/quy-tac" })).toBe("/nhap-mon/quy-tac");
    expect(next({ lastPath: "/nhap-mon/quy-tac", foundation: ["quy-tac"] })).toBe("/nhap-mon/net-chu");
    expect(next({ lastPath: "/hsk/2/1", units: { "hsk2-01": tabs } })).toBe("/hsk/2/2");
    const last = UNIT_OUTLINE.at(-1)!;
    expect(next({ lastPath: `/hsk/${last.level}/${last.order}`, units: { [last.id]: tabs } })).toBe(
      "/nhap-mon/thanh-dieu",
    );
  });

  it("adds new words as due today without resetting ones already studied", () => {
    const before = parseProgress({ cards: { "hsk1-a": card("hsk1-a", "2027-01-30", 40) } });
    const after = addCards(before, ["hsk1-a", "hsk1-b"], "2026-12-22");
    expect(after.cards["hsk1-a"]?.intervalDays).toBe(40);
    expect(countDue(after, "2026-12-22")).toBe(1);
  });
});
