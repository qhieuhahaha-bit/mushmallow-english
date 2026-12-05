import { normalizeForSearch } from "./utils";

/** Accent-insensitive match: every word typed must appear in the item text. */
export function matchesSearch(haystack: string, query: string): boolean {
  const target = normalizeForSearch(haystack);
  return normalizeForSearch(query)
    .split(" ")
    .filter(Boolean)
    .every((word) => target.includes(word));
}
