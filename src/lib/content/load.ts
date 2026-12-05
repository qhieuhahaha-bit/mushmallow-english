/**
 * Reads every JSON file under content/ (except content/samples) from disk.
 * Synchronous on purpose: pages call it while prerendering at build time.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import type { RawContentFile } from "./validate";

/** Design samples have their own loader and are not seeded. */
const SKIP_DIRS = new Set(["samples"]);

function walk(dir: string): string[] {
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) return SKIP_DIRS.has(name) ? [] : walk(full);
      return name.endsWith(".json") ? [full] : [];
    });
}

export function loadContentFiles(root: string): { raw: RawContentFile[]; unreadable: string[] } {
  const raw: RawContentFile[] = [];
  const unreadable: string[] = [];
  for (const full of walk(root)) {
    const path = relative(root, full);
    try {
      raw.push({ path, data: JSON.parse(readFileSync(full, "utf8")) });
    } catch (error) {
      unreadable.push(`✗ ${path}: JSON không hợp lệ (${(error as Error).message})`);
    }
  }
  return { raw, unreadable };
}
