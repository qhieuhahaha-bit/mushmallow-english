import { GAMES, type GamePool, type GameSlug, type GameWord, type Round } from "./types";

export type Rng = () => number;

/** Small seeded generator so rounds can be tested; the page seeds it with Math.random. */
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const sub = (w: GameWord) => [w.ipa, w.pos].filter(Boolean).join(" · ") || undefined;
export const normalizeAnswer = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "");

/** Meanings that mislead: same meaning text as the right answer would make two options correct. */
function distractors<T>(
  pool: readonly T[],
  pick: (x: T) => string,
  right: string,
  n: number,
  rng: Rng,
  prefer?: (x: T) => boolean,
) {
  const all = shuffle(pool, rng).filter((x) => pick(x) !== right);
  const ordered = prefer ? [...all.filter(prefer), ...all.filter((x) => !prefer(x))] : all;
  const out: string[] = [];
  for (const x of ordered) {
    const v = pick(x);
    if (!out.includes(v)) out.push(v);
    if (out.length === n) break;
  }
  return out;
}

const singleWord = (w: GameWord) => /^[A-Za-z]+$/.test(w.headword);
/** The example contains the headword exactly, so it can be blanked out. */
const blankable = (w: GameWord) =>
  !!w.exampleEn && new RegExp(`(^|[^A-Za-z])${escape(w.headword)}(?![A-Za-z])`, "i").test(w.exampleEn);
const buildable = (w: GameWord) => {
  const n = w.exampleEn?.split(/\s+/).length ?? 0;
  return n >= 4 && n <= 12;
};

/** Words a game can use, so the hub can tell the learner when a source is too small. */
export function usableWords(game: GameSlug, pool: GamePool): GameWord[] {
  switch (game) {
    case "fill-in-the-blanks":
      return pool.words.filter(blankable);
    case "sentence-building":
      return pool.words.filter(buildable);
    case "word-scramble":
      return pool.words.filter((w) => singleWord(w) && w.headword.length >= 4 && w.headword.length <= 10);
    case "spelling-challenge":
      return pool.words.filter((w) => singleWord(w) && w.headword.length >= 3);
    default:
      return pool.words;
  }
}

/** Fewest usable items a game needs to make a round with distinct options. */
export const MIN_ITEMS: Record<GameSlug, number> = {
  flashcards: 3,
  "word-matching": 5,
  "multiple-choice": 4,
  "fill-in-the-blanks": 4,
  "sentence-building": 3,
  "word-scramble": 3,
  "spelling-challenge": 3,
  "grammar-challenge": 3,
  "listening-quiz": 4,
  "vocabulary-race": 4,
};

export function canPlay(game: GameSlug, pool: GamePool): boolean {
  if (game === "grammar-challenge") return pool.questions.length >= MIN_ITEMS[game];
  const usable = usableWords(game, pool).length;
  // Games that offer wrong options need at least 4 different words overall.
  const needsOthers = [
    "multiple-choice",
    "fill-in-the-blanks",
    "listening-quiz",
    "vocabulary-race",
    "word-matching",
  ].includes(game);
  return usable >= MIN_ITEMS[game] && (!needsOthers || pool.words.length >= 4);
}

function meaningChoice(w: GameWord, pool: GamePool, rng: Rng, id: string, toVi: boolean): Round {
  if (toVi) {
    return {
      kind: "choice",
      id,
      prompt: w.headword,
      sub: sub(w),
      speak: w.headword,
      promptLang: "en",
      optionLang: "vi",
      options: shuffle(
        [
          w.meaningVi,
          ...distractors(
            pool.words,
            (x) => x.meaningVi,
            w.meaningVi,
            3,
            rng,
            (x) => x.pos === w.pos,
          ),
        ],
        rng,
      ),
      answer: w.meaningVi,
    };
  }
  return {
    kind: "choice",
    id,
    prompt: w.meaningVi,
    sub: w.pos,
    promptLang: "vi",
    optionLang: "en",
    options: shuffle(
      [
        w.headword,
        ...distractors(
          pool.words,
          (x) => x.headword,
          w.headword,
          3,
          rng,
          (x) => x.pos === w.pos,
        ),
      ],
      rng,
    ),
    answer: w.headword,
  };
}

/** Rounds for a game; the page seeds `rng` with Math.random. */
export function buildRounds(game: GameSlug, pool: GamePool, rng: Rng): Round[] {
  const words = shuffle(usableWords(game, pool), rng);
  const take = (n: number) => words.slice(0, n);
  switch (game) {
    case "flashcards":
      return take(10).map((word, i) => ({ kind: "card", id: `c${i}`, word }));
    case "word-matching": {
      const pairs = take(15).map((w) => ({ en: w.headword, vi: w.meaningVi }));
      const rounds: Round[] = [];
      for (let i = 0; i + 5 <= pairs.length; i += 5)
        rounds.push({ kind: "match", id: `m${i}`, pairs: pairs.slice(i, i + 5) });
      return rounds;
    }
    case "multiple-choice":
      return take(10).map((w, i) => meaningChoice(w, pool, rng, `q${i}`, i % 2 === 0));
    case "vocabulary-race":
      // More rounds than anyone can answer in a minute; the timer ends the game.
      return shuffle(pool.words, rng)
        .slice(0, 60)
        .map((w, i) => meaningChoice(w, pool, rng, `r${i}`, rng() < 0.5));
    case "listening-quiz":
      return take(10).map((w, i) => ({
        kind: "choice",
        id: `l${i}`,
        prompt: "Nghe và chọn nghĩa đúng",
        speak: w.headword,
        listen: true,
        promptLang: "vi",
        optionLang: "vi",
        options: shuffle(
          [
            w.meaningVi,
            ...distractors(
              pool.words,
              (x) => x.meaningVi,
              w.meaningVi,
              3,
              rng,
              (x) => x.pos === w.pos,
            ),
          ],
          rng,
        ),
        answer: w.meaningVi,
        explain: `${w.headword}${w.ipa ? ` ${w.ipa}` : ""}: ${w.meaningVi}`,
      }));
    case "fill-in-the-blanks":
      return take(10).map((w, i) => {
        const re = new RegExp(`(^|[^A-Za-z])${escape(w.headword)}(?![A-Za-z])`, "i");
        return {
          kind: "choice",
          id: `f${i}`,
          prompt: w.exampleEn!.replace(re, (m, pre: string) => `${pre}_____`),
          sub: w.exampleVi ?? undefined,
          promptLang: "en",
          optionLang: "en",
          options: shuffle(
            [
              w.headword,
              ...distractors(
                pool.words,
                (x) => x.headword,
                w.headword,
                3,
                rng,
                (x) => x.pos === w.pos,
              ),
            ],
            rng,
          ),
          answer: w.headword,
          explain: `${w.exampleEn} (${w.meaningVi})`,
        } satisfies Round;
      });
    case "sentence-building":
      return take(8).map((w, i) => {
        const tokens = w.exampleEn!.split(/\s+/);
        let mixed = shuffle(tokens, rng);
        if (mixed.join(" ") === tokens.join(" ")) mixed = [...mixed].reverse();
        return {
          kind: "order",
          id: `s${i}`,
          prompt: w.exampleVi ?? w.meaningVi,
          words: mixed,
          answer: tokens.join(" "),
          explain: `Từ khóa: ${w.headword} (${w.meaningVi})`,
        } satisfies Round;
      });
    case "word-scramble":
      return take(10).map((w, i) => {
        const letters = w.headword.toLowerCase().split("");
        let mixed = shuffle(letters, rng);
        if (mixed.join("") === letters.join("")) mixed = [...mixed].reverse();
        return {
          kind: "type",
          id: `w${i}`,
          prompt: mixed.join(" ").toUpperCase(),
          sub: `Gợi ý: ${w.meaningVi} (${w.pos})`,
          answers: [w.headword.toLowerCase()],
          explain: `${w.headword}${w.ipa ? ` ${w.ipa}` : ""}`,
        } satisfies Round;
      });
    case "spelling-challenge":
      return take(10).map((w, i) => ({
        kind: "type",
        id: `p${i}`,
        prompt: "Nghe và gõ từ bạn nghe được",
        sub: `Gợi ý nghĩa: ${w.meaningVi}`,
        speak: w.headword,
        answers: [w.headword.toLowerCase()],
        explain: `${w.headword}${w.ipa ? ` ${w.ipa}` : ""}`,
      }));
    case "grammar-challenge":
      return shuffle(pool.questions, rng)
        .slice(0, 10)
        .map((q, i) => ({
          kind: "choice",
          id: `g${i}`,
          prompt: q.prompt,
          promptLang: "en",
          optionLang: "en",
          options: shuffle(q.options, rng),
          answer: q.answer,
          explain: q.explanationVi,
        }));
  }
}

export const isGame = (slug: string): slug is GameSlug => GAMES.some((g) => g.slug === slug);
