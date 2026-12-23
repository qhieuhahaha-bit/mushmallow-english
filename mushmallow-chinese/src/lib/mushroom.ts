import mushroom from "@/data/mushroom.json";
import { DAILY_GOALS, goalsReached } from "@/lib/goals";
import type { Sentence } from "@/types/content";
import type { DayKey, ProgressState } from "@/types/progress";

/** Each stage starts at a total number of days studied. Days off never make the mushroom shrink. */
export const MUSHROOM_STAGES = mushroom.stages;

export interface MushroomState {
  /** Index in MUSHROOM_STAGES. */
  stage: number;
  days: number;
  /** Days still needed for the next stage; null at the last one. */
  daysLeft: number | null;
  /** How much of the way from this stage to the next is done, 0–100. */
  percent: number;
  awake: boolean;
  /** It reached this stage today. */
  justGrew: boolean;
  sayings: Sentence[];
}

/** Worked out from the days studied, so it is the same on every device without being saved. */
export function mushroomState(state: ProgressState, today: DayKey): MushroomState {
  const days = new Set(state.activeDays).size;
  const awake = state.activeDays.includes(today);
  const stage = MUSHROOM_STAGES.findLastIndex((s) => days >= s.days);
  const start = MUSHROOM_STAGES[stage]?.days ?? 0;
  const next = MUSHROOM_STAGES[stage + 1]?.days;
  const mood = !awake ? "asleep" : goalsReached(state, today) === DAILY_GOALS.length ? "goalsDone" : "awake";
  return {
    stage,
    days,
    daysLeft: next === undefined ? null : next - days,
    percent: next === undefined ? 100 : ((days - start) / (next - start)) * 100,
    awake,
    justGrew: awake && days === start,
    sayings: mushroom.sayings[mood],
  };
}
