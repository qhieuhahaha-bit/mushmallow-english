import type { OrderingExercise, Unit, Word } from "@/types/content";

export type ChoiceQuestion = {
  type: "meaning" | "listening";
  id: string;
  word: Word;
  /** Shuffled, and includes `word`. */
  options: Word[];
};

export type OrderingQuestion = {
  type: "ordering";
  id: string;
  exercise: OrderingExercise;
  /** Tokens in shuffled order. */
  tokens: string[];
};

export type Question = ChoiceQuestion | OrderingQuestion;

const MEANING_COUNT = 5;
const LISTENING_COUNT = 4;
const EXTRA_COUNT = 4;
const OPTION_COUNT = 4;

export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j] as T, result[i] as T];
  }
  return result;
}

/** Characters with several readings: a speech engine cannot know which one is meant when they stand alone. */
export const AMBIGUOUS_ALONE = new Set("得地还长只过着了教为干种分重空倒弹落数转背当量咳血待场降假片啊炸挑切");

const sound = (word: Word) => word.pinyin.toLowerCase().replace(/[\s']/g, "");

/** "bà ngoại (miền Bắc)" and "bà ngoại" would both be right answers. */
const glosses = (word: Word) => word.meaning.replace(/\s*\(.*?\)/g, "").split(/[,;] */);
const sharesMeaning = (a: Word, b: Word) => glosses(a).some((gloss) => glosses(b).includes(gloss));

/** No two options share a meaning, a sound or a character, so only one is right and none looks like a repeat. */
export function pickOptions(word: Word, pool: readonly Word[], random: () => number): Word[] {
  const options = [word];
  for (const other of shuffle(pool, random)) {
    if (options.length === OPTION_COUNT) break;
    const isDistinct = options.every(
      (o) => !sharesMeaning(o, other) && sound(o) !== sound(other) && o.hanzi !== other.hanzi,
    );
    if (isDistinct) options.push(other);
  }
  return shuffle(options, random);
}

/** Never starts from an order that is already an accepted answer. */
function shuffleTokens(exercise: OrderingExercise, random: () => number): string[] {
  let tokens = shuffle(exercise.tokens, random);
  for (let turn = 1; turn < tokens.length && isOrderCorrect(exercise, tokens); turn++) {
    tokens = [...tokens.slice(1), ...tokens.slice(0, 1)];
  }
  return tokens;
}

export const makeChoice = (
  type: ChoiceQuestion["type"],
  word: Word,
  pool: readonly Word[],
  random: () => number,
): ChoiceQuestion => ({ type, id: `${type}-${word.id}`, word, options: pickOptions(word, pool, random) });

export const makeOrdering = (exercise: OrderingExercise, random: () => number): OrderingQuestion => ({
  type: "ordering",
  id: exercise.id,
  exercise,
  tokens: shuffleTokens(exercise, random),
});

/** One practice round. Listening is left out when the device cannot speak Chinese. */
export function buildSession(
  unit: Pick<Unit, "words" | "extra" | "ordering">,
  { audio, random = Math.random }: { audio: boolean; random?: () => number },
): Question[] {
  const choice = (type: ChoiceQuestion["type"], count: number): ChoiceQuestion[] =>
    shuffle(
      unit.words.filter((word) => type === "meaning" || !AMBIGUOUS_ALONE.has(word.hanzi)),
      random,
    )
      .slice(0, count)
      .map((word) => makeChoice(type, word, unit.words, random));

  // A unit may have as few as three extra words, too few to fill the options by themselves.
  const extra = shuffle(unit.extra, random)
    .slice(0, EXTRA_COUNT)
    .map((word) => makeChoice("meaning", word, [...unit.extra, ...unit.words], random));

  return [
    ...choice("meaning", MEANING_COUNT),
    ...extra,
    ...(audio ? choice("listening", LISTENING_COUNT) : []),
    ...unit.ordering.map((exercise) => makeOrdering(exercise, random)),
  ];
}

/** Compares the finished sentence, so two identical tokens can be swapped freely. */
export function isOrderCorrect(exercise: OrderingExercise, answer: readonly string[]): boolean {
  return [exercise.tokens, ...(exercise.alternatives ?? [])].some((order) => order.join("") === answer.join(""));
}
