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
const OPTION_COUNT = 4;

export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j] as T, result[i] as T];
  }
  return result;
}

const sound = (word: Word) => word.pinyin.toLowerCase().replace(/[\s']/g, "");

/** Wrong options never share the meaning or the sound of the answer, so only one option is right. */
function pickOptions(word: Word, pool: readonly Word[], random: () => number): Word[] {
  const others = shuffle(pool, random).filter(
    (other) => other.id !== word.id && other.meaning !== word.meaning && sound(other) !== sound(word),
  );
  return shuffle([word, ...others.slice(0, OPTION_COUNT - 1)], random);
}

/** Never starts from an order that is already an accepted answer. */
function shuffleTokens(exercise: OrderingExercise, random: () => number): string[] {
  let tokens = shuffle(exercise.tokens, random);
  for (let turn = 1; turn < tokens.length && isOrderCorrect(exercise, tokens); turn++) {
    tokens = [...tokens.slice(1), ...tokens.slice(0, 1)];
  }
  return tokens;
}

/** One practice round. Listening is left out when the device cannot speak Chinese. */
export function buildSession(
  unit: Pick<Unit, "words" | "ordering">,
  { audio, random = Math.random }: { audio: boolean; random?: () => number },
): Question[] {
  const choice = (type: ChoiceQuestion["type"], count: number): ChoiceQuestion[] =>
    shuffle(unit.words, random)
      .slice(0, count)
      .map((word) => ({ type, id: `${type}-${word.id}`, word, options: pickOptions(word, unit.words, random) }));

  return [
    ...choice("meaning", MEANING_COUNT),
    ...(audio ? choice("listening", LISTENING_COUNT) : []),
    ...unit.ordering.map((exercise): OrderingQuestion => ({
      type: "ordering",
      id: exercise.id,
      exercise,
      tokens: shuffleTokens(exercise, random),
    })),
  ];
}

/** Compares the finished sentence, so two identical tokens can be swapped freely. */
export function isOrderCorrect(exercise: OrderingExercise, answer: readonly string[]): boolean {
  return [exercise.tokens, ...(exercise.alternatives ?? [])].some((order) => order.join("") === answer.join(""));
}
