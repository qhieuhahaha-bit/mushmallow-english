import { normalizeForSearch } from "./utils";

export type SearchGroup = "word" | "topic" | "lesson" | "practice" | "prompt";

export interface SearchDoc {
  id: string;
  group: SearchGroup;
  title: string;
  subtitle: string | null;
  /** Short label such as "IELTS Beginner · Từ vựng". */
  hint: string;
  href: string;
  /** "level:topic-slug", shared by the content of one topic. */
  topic?: string;
  /** Names of the item: headword, meaning, titles. */
  keys: string[];
  /** Word family and synonyms. */
  related?: string[];
  /** Sentences inside the item. */
  body: string[];
}

export interface SearchHit {
  id: string;
  kind: SearchGroup;
  title: string;
  subtitle: string | null;
  hint: string;
  href: string;
  /** Why it is shown when the name itself does not contain the query. */
  note?: string;
}

/** Most results shown per group. */
export const GROUP_LIMIT: Record<SearchGroup, number> = { word: 15, topic: 6, lesson: 10, practice: 10, prompt: 8 };

const SPACES = /[^\p{L}\p{N}]+/gu;
const hasAccent = (s: string) => normalizeForSearch(s) !== s.toLowerCase().trim().replace(/\s+/g, " ");

function matcher(query: string) {
  // A query typed with Vietnamese accents must match them ("tội" is not "tôi").
  const accented = hasAccent(query);
  const clean = (s: string) =>
    ` ${(accented ? s.normalize("NFC").toLowerCase() : normalizeForSearch(s)).replace(SPACES, " ").trim()} `;
  const q = clean(query).trim();
  // "crime" also finds "criminal"; limited to these endings so "state" does not find "station".
  const stem = /^[a-z]{4,}e$/.test(q) ? q.slice(0, -1) : null;
  const family = stem ? new RegExp(` ${stem}(es|ed|er|ing|al|ally|inal|inals|inality|ion|ive)? `) : null;
  return {
    q,
    clean,
    /** 3 = the whole text, 2 = a whole word or phrase, 1 = the start of a word or a related form. */
    score(text: string): number {
      const t = clean(text);
      if (t === ` ${q} `) return 3;
      if (t.includes(` ${q} `) || t.includes(` ${q}s `)) return 2;
      if (t.includes(` ${q}`) || family?.test(t)) return 1;
      return 0;
    },
  };
}

function snippet(sentence: string, find: (text: string) => number): string {
  const words = sentence.split(/\s+/);
  if (words.length <= 16) return sentence;
  const at = Math.max(
    words.findIndex((_, i) => find(words.slice(i, i + 3).join(" ")) > 0),
    0,
  );
  const from = Math.max(at - 6, 0);
  return `${from > 0 ? "…" : ""}${words.slice(from, from + 16).join(" ")}${from + 16 < words.length ? "…" : ""}`;
}

/** One letter missing, added, wrong or swapped. */
function oneSlip(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const rest = (x: string, y: number) => x.slice(y);
  return (
    rest(a, i + 1) === rest(b, i + 1) ||
    rest(a, i + 1) === rest(b, i) ||
    rest(a, i) === rest(b, i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(a, i + 2) === rest(b, i + 2))
  );
}

export function search(docs: SearchDoc[], query: string): SearchHit[] {
  const m = matcher(query);
  if (m.q.length < 2) return [];

  // Topics named by the query: everything filed under them is related.
  const namedTopics = new Map<string, string>();
  for (const d of docs) {
    if (d.group === "topic" && d.topic && d.keys.some((k) => m.score(k) > 0)) namedTopics.set(d.topic, d.title);
  }

  const found: { hit: SearchHit; rank: number }[] = [];
  for (const d of docs) {
    const name = Math.max(0, ...d.keys.map((k) => m.score(k)));
    let rank = name ? 100 + name * 10 : 0;
    let note: string | undefined;
    if (!rank) {
      const form = d.related?.find((r) => m.score(r) > 0);
      if (form) {
        rank = 60;
        note = `Liên quan: ${form}`;
      }
    }
    if (!rank) {
      let best = 0;
      let sentence = "";
      for (const s of d.body) {
        const sc = m.score(s);
        if (sc > best) [best, sentence] = [sc, s];
      }
      if (best) {
        rank = 30 + best * 10;
        note = snippet(sentence, m.score);
      }
    }
    if (!rank && d.topic && namedTopics.has(d.topic)) {
      rank = 10;
      note = `Cùng chủ đề ${namedTopics.get(d.topic)}`;
    }
    if (rank) {
      const { id, group, title, subtitle, hint, href } = d;
      found.push({ hit: { id, kind: group, title, subtitle, hint, href, note }, rank });
    }
  }

  // Forgive a typo only when nothing matched ("enviroment").
  if (!found.length && /^[a-z]{5,}$/.test(m.q)) {
    for (const d of docs) {
      if (d.group !== "word" && d.group !== "topic") continue;
      const near = d.keys.flatMap((k) => m.clean(k).trim().split(" ")).find((w) => oneSlip(w, m.q));
      if (!near) continue;
      const { id, group, title, subtitle, hint, href } = d;
      found.push({ hit: { id, kind: group, title, subtitle, hint, href, note: `Có phải bạn muốn tìm: ${near}` }, rank: 1 });
    }
  }

  found.sort((a, b) => b.rank - a.rank || a.hit.title.length - b.hit.title.length || a.hit.title.localeCompare(b.hit.title));
  const count: Partial<Record<SearchGroup, number>> = {};
  return found.flatMap(({ hit }) => {
    const n = (count[hit.kind] ?? 0) + 1;
    count[hit.kind] = n;
    return n <= GROUP_LIMIT[hit.kind] ? [hit] : [];
  });
}
