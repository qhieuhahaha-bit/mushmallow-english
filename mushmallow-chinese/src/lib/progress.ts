import { FOUNDATION_SECTIONS, sectionHref } from "@/data/foundation/sections";
import { addDays, todayKey } from "@/lib/day";
import { createPersistentStore, useStoredValue } from "@/lib/storage";
import type { FoundationSectionId, HskLevel, Stage } from "@/types/content";
import type { DayKey, ExamAttempt, ProgressState, SrsCard, UnitProgress } from "@/types/progress";

/** A word counts as known once the learner still remembers it after three weeks. */
export const KNOWN_INTERVAL_DAYS = 21;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

export function parseProgress(saved: unknown): ProgressState {
  const value = isRecord(saved) ? saved : {};
  const isCard = (card: unknown) =>
    isRecord(card) && typeof card.due === "string" && typeof card.intervalDays === "number";
  const isUnit = (unit: unknown) => isRecord(unit) && Array.isArray(unit.completedTabs);
  const entries = (record: unknown, valid: (v: unknown) => boolean) =>
    Object.fromEntries(Object.entries(isRecord(record) ? record : {}).filter(([, v]) => valid(v)));

  return {
    version: 1,
    lastPath: typeof value.lastPath === "string" ? value.lastPath : null,
    foundation: FOUNDATION_SECTIONS.map((s) => s.id).filter((id) => list(value.foundation).includes(id)),
    units: entries(value.units, isUnit) as Record<string, UnitProgress>,
    cards: entries(value.cards, isCard) as Record<string, SrsCard>,
    activeDays: list(value.activeDays).filter((d): d is DayKey => typeof d === "string"),
    exams: list(value.exams).filter(isRecord) as unknown as ExamAttempt[],
  };
}

export const progressStore = createPersistentStore("mushmallow-chinese:progress", parseProgress);

/** null until hydrated. */
export function useProgress(): ProgressState | null {
  return useStoredValue(progressStore);
}

function withActivity(state: ProgressState, today: DayKey): ProgressState {
  return state.activeDays.includes(today) ? state : { ...state, activeDays: [...state.activeDays, today] };
}

/** Count today towards the streak. Call it for any real learning action. */
export function recordActivity() {
  const today = todayKey();
  if (!progressStore.get().activeDays.includes(today)) progressStore.set((s) => withActivity(s, today));
}

export function rememberPath(path: string) {
  if (progressStore.get().lastPath !== path) progressStore.set((s) => ({ ...s, lastPath: path }));
}

export function setSectionDone(id: FoundationSectionId, done: boolean) {
  progressStore.set((s) => {
    const rest = s.foundation.filter((other) => other !== id);
    return done ? withActivity({ ...s, foundation: [...rest, id] }, todayKey()) : { ...s, foundation: rest };
  });
}

/** Days studied in a row. Today not being studied yet does not break the streak until the day is over. */
export function countStreak(activeDays: readonly DayKey[], today: DayKey): number {
  const days = new Set(activeDays);
  let day = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(day)) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

export function countKnown(state: ProgressState): number {
  return Object.values(state.cards).filter((card) => card.intervalDays >= KNOWN_INTERVAL_DAYS).length;
}

export function countDue(state: ProgressState, today: DayKey): number {
  return Object.values(state.cards).filter((card) => card.due <= today).length;
}

/** Word ids start with their level, e.g. "hsk1-ni-hao". */
function countStudied(state: ProgressState, level: HskLevel): number {
  return Object.keys(state.cards).filter((id) => id.startsWith(`hsk${level}-`)).length;
}

export interface StageProgress {
  done: number;
  total: number;
  unit: "phần" | "từ";
}

export function stageProgress(state: ProgressState, stage: Stage): StageProgress {
  if (stage.level === null) {
    return { done: state.foundation.length, total: FOUNDATION_SECTIONS.length, unit: "phần" };
  }
  return { done: countStudied(state, stage.level), total: stage.newWords ?? 0, unit: "từ" };
}

export interface NextStep {
  href: string;
  title: string;
  summary: string;
  mark: string;
}

/** The unfinished lesson opened last, otherwise the first unfinished one. */
export function nextStep(state: ProgressState): NextStep {
  const open = FOUNDATION_SECTIONS.filter((section) => !state.foundation.includes(section.id));
  const section = open.find((s) => sectionHref(s.id) === state.lastPath) ?? open[0];
  if (section) return { ...section, href: sectionHref(section.id) };
  return { href: "/hsk/1", title: "HSK 1", summary: "Bạn đã xong Nhập môn.", mark: "一" };
}
