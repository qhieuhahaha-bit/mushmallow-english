import { createPersistentStore, useStore } from "@/lib/storage";
import type { Settings } from "@/types/progress";

export const DEFAULT_SETTINGS: Settings = { showPinyin: true, speechRate: 1 };

export function parseSettings(saved: unknown): Settings {
  const value = (typeof saved === "object" && saved !== null ? saved : {}) as Record<string, unknown>;
  return {
    showPinyin: typeof value.showPinyin === "boolean" ? value.showPinyin : DEFAULT_SETTINGS.showPinyin,
    speechRate: value.speechRate === 0.75 ? 0.75 : DEFAULT_SETTINGS.speechRate,
  };
}

export const settingsStore = createPersistentStore("mushmallow-chinese:settings", parseSettings);

export function useSettings(): Settings {
  return useStore(settingsStore, DEFAULT_SETTINGS);
}
