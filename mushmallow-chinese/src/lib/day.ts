import { useSyncExternalStore } from "react";

import type { DayKey } from "@/types/progress";

/** The learner's local calendar day; toISOString would switch days at 7 a.m. in Vietnam. */
export function toDayKey(date: Date): DayKey {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const todayKey = () => toDayKey(new Date());

export function addDays(day: DayKey, amount: number): DayKey {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
  return toDayKey(new Date(year, month - 1, date + amount));
}

function subscribe(listener: () => void) {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
}

/** Today, refreshed when the learner comes back to a tab left open overnight. null until hydrated. */
export function useToday(): DayKey | null {
  return useSyncExternalStore<DayKey | null>(subscribe, todayKey, () => null);
}
