/** Bands the learner has, by test or prompt slug. */
export type Bands = Record<string, number>;

export interface MockSlugs {
  listening: string;
  reading: string;
  writing: readonly string[];
  speaking: readonly string[];
}

/** IELTS rounding: to the nearest half band, with .25 and .75 going up. */
export const roundBand = (n: number) => Math.round(n * 2) / 2;

/** Band per skill; null until every part of the skill has one. Writing Task 2 counts twice as much as Task 1. */
export function skillBands(mock: MockSlugs, bands: Bands) {
  const [t1, t2] = mock.writing.map((s) => bands[s]);
  const parts = mock.speaking.map((s) => bands[s]);
  return {
    listening: bands[mock.listening] ?? null,
    reading: bands[mock.reading] ?? null,
    writing: t1 === undefined || t2 === undefined ? null : roundBand((t1 + 2 * t2) / 3),
    speaking: parts.some((b) => b === undefined) ? null : roundBand(parts.reduce((a, b) => a + b, 0) / parts.length),
  };
}

/** Overall band: the mean of the four skills, or null while one is missing. */
export function overallOf(skills: ReturnType<typeof skillBands>): number | null {
  const v = Object.values(skills);
  if (v.some((b) => b === null)) return null;
  return roundBand((v as number[]).reduce((a, b) => a + b, 0) / v.length);
}

/** "site": given by this website. "self": typed in by the learner from an AI chat of their own. */
type BandSource = "site" | "self";
const key = (slug: string, source: BandSource) => `mm-${source === "self" ? "self-" : ""}band:${slug}`;

/** Keeps a band in this browser, so a full mock can add it up; null clears one the learner typed in. */
export function rememberBand(slug: string, band: number | null, source: BandSource = "site") {
  if (band === null && source === "site") return;
  try {
    if (band === null) window.localStorage.removeItem(key(slug, source));
    else window.localStorage.setItem(key(slug, source), String(band));
  } catch {
    // Storage blocked: the result still shows, it just is not remembered.
  }
}

export function rememberedBand(slug: string, source: BandSource = "site"): number | undefined {
  try {
    const raw = window.localStorage.getItem(key(slug, source));
    const n = raw === null ? NaN : Number(raw);
    return n >= 0 && n <= 9 ? n : undefined;
  } catch {
    return undefined;
  }
}
