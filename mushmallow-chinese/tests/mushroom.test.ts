import { describe, expect, it } from "vitest";

import mushroom from "@/data/mushroom.json";
import { addDays } from "@/lib/day";
import { MUSHROOM_STAGES, mushroomState } from "@/lib/mushroom";
import { syllables } from "@/lib/pinyin";
import { parseProgress } from "@/lib/progress";

const TODAY = "2026-12-23";
/** Studied on `count` days, the last one `ago` days before today. */
const after = (count: number, ago = 0) =>
  mushroomState(
    parseProgress({ activeDays: Array.from({ length: count }, (_, i) => addDays(TODAY, -i - ago)) }),
    TODAY,
  );

describe("mushroom", () => {
  it("starts as a spore and grows on the day a stage is reached", () => {
    expect(after(0)).toMatchObject({ stage: 0, daysLeft: 1, percent: 0, awake: false, justGrew: false });
    MUSHROOM_STAGES.slice(1).forEach(({ days }, i) => {
      expect(after(days - 1).stage).toBe(i);
      expect(after(days)).toMatchObject({ stage: i + 1, justGrew: true, awake: true });
    });
    expect(after(5)).toMatchObject({ stage: 2, daysLeft: 2, percent: 50, justGrew: false });
    expect(after(300)).toMatchObject({ stage: MUSHROOM_STAGES.length - 1, daysLeft: null, percent: 100 });
  });

  it("only sleeps during a break, and does not shrink", () => {
    expect(after(14, 40)).toMatchObject({ stage: 4, awake: false, justGrew: false });
  });

  it("says something else once the daily goals are done", () => {
    const daily = { [TODAY]: { words: 10, characters: 3, games: 1 } };
    const done = mushroomState(parseProgress({ activeDays: [TODAY], daily }), TODAY);
    expect(done.sayings).toBe(mushroom.sayings.goalsDone);
  });

  it("writes pinyin for every character", () => {
    for (const { hanzi, pinyin } of Object.values(mushroom.sayings).flat()) {
      const characters = hanzi
        .match(/\p{Script=Han}/gu)!
        .join("")
        .replace(/点儿/g, "点");
      const read = pinyin
        .toLowerCase()
        .replace(/[^\p{L}\p{M} ]/gu, "")
        .replace(/diǎnr/g, "diǎn");
      expect(syllables(read).length, hanzi).toBe(characters.length);
    }
  });
});
