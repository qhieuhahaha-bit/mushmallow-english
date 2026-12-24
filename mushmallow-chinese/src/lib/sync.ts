import { canonical, mergeProgress } from "@/lib/merge";
import { parseProgress, progressStore } from "@/lib/progress";
import { createPersistentStore } from "@/lib/storage";
import type { ProgressState } from "@/types/progress";

export interface SavedProgress {
  data: unknown;
  revision: number;
}

/** The learner's row on the server. Writes return false when another device was faster. */
export interface ProgressBackend {
  read: () => Promise<SavedProgress | null>;
  insert: (data: ProgressState) => Promise<boolean>;
  update: (data: ProgressState, revision: number) => Promise<boolean>;
}

/** The account that the progress on this device belongs to; null while nobody has signed in yet. */
export const ownerStore = createPersistentStore<string | null>("mushmallow-chinese:owner", (saved) =>
  typeof saved === "string" ? saved : null,
);

const setAsideKey = (userId: string) => `mushmallow-chinese:progress:${userId}`;

/**
 * Progress made before signing in moves into the account. Progress of another account must not, so it
 * is set aside on this device until that person signs in again.
 */
export function switchOwner(userId: string) {
  const owner = ownerStore.get();
  if (owner === userId) return;
  if (owner !== null) {
    // Not caught: if it cannot be set aside, it must not be replaced either.
    localStorage.setItem(setAsideKey(owner), JSON.stringify(progressStore.get()));
    const own = localStorage.getItem(setAsideKey(userId));
    progressStore.set(() => parseProgress(own === null ? undefined : JSON.parse(own)));
    localStorage.removeItem(setAsideKey(userId));
  }
  ownerStore.set(() => userId);
}

const MAX_ATTEMPTS = 5;

/** Pull, merge, push. Learning may go on meanwhile, so the local state is read after the waiting. */
export async function syncProgress(backend: ProgressBackend, userId: string): Promise<void> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const saved = await backend.read();
    // Someone else signed in meanwhile, perhaps in another tab.
    if (ownerStore.get() !== userId) return;
    if (saved && (saved.data as ProgressState).version !== 1) throw new Error("Saved by a newer version of the app");

    const remote = saved && parseProgress(saved.data);
    const local = progressStore.get();
    const merged = mergeProgress(local, remote ?? parseProgress(undefined));
    if (canonical(merged) !== canonical(local)) progressStore.set(() => merged);
    if (remote && canonical(merged) === canonical(remote)) return;
    if (await (saved ? backend.update(merged, saved.revision) : backend.insert(merged))) return;
  }
  throw new Error("Other devices keep saving at the same time");
}
