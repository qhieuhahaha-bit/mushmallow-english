import { describe, expect, it } from "vitest";

import { addDays, toDayKey } from "@/lib/day";
import { countDue, countKnown, countStreak, nextStep, parseProgress, stageProgress } from "@/lib/progress";
import { STAGES } from "@/data/levels";

const card = (wordId: string, due: string, intervalDays: number) => ({ wordId, due, intervalDays });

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

  it("continues the open lesson, then the first unfinished one, then HSK 1", () => {
    expect(nextStep(parseProgress(undefined)).href).toBe("/nhap-mon/thanh-dieu");
    expect(nextStep(parseProgress({ lastPath: "/nhap-mon/bo-thu" })).href).toBe("/nhap-mon/bo-thu");
    expect(nextStep(parseProgress({ lastPath: "/nhap-mon/bo-thu", foundation: ["bo-thu"] })).href).toBe(
      "/nhap-mon/thanh-dieu",
    );
    const all = ["thanh-dieu", "pinyin", "quy-tac", "net-chu", "bo-thu"];
    expect(nextStep(parseProgress({ foundation: all })).href).toBe("/hsk/1");
  });
});
