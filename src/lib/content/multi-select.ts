/**
 * "Choose TWO letters" questions. The printed test gives them two numbers
 * (21 and 22) and one mark each, in any order, so each number is a question of
 * its own: consecutive multi_select questions with the same prompt and options
 * form one set. The first number holds the first chosen letter, and so on.
 */
interface Item {
  type: string;
  prompt: string;
  options?: readonly (string | { text: string })[];
}

const signature = (q: Item) => JSON.stringify([q.prompt, q.options?.map((o) => (typeof o === "string" ? o : o.text))]);

/** Where the set containing question `i` starts and how many answers it wants; null for other types. */
export function multiSet(questions: readonly Item[], i: number): { start: number; size: number } | null {
  if (questions[i]?.type !== "multi_select") return null;
  const same = (j: number) =>
    questions[j]?.type === "multi_select" && signature(questions[j]) === signature(questions[i]);
  let start = i;
  while (same(start - 1)) start--;
  let end = i;
  while (same(end + 1)) end++;
  return { start, size: end - start + 1 };
}

/** The database lists every correct option of a set in one string. */
export const KEY_SEPARATOR = " / ";

export function isKeyText(type: string, answer: string | null, text: string) {
  if (answer === null) return false;
  return type === "multi_select" ? answer.split(KEY_SEPARATOR).includes(text) : answer === text;
}

/** Ticks or unticks a letter; keeps letters in order and never more than `size`. */
export function toggleChoice(chosen: string[], id: string, size: number): string[] {
  if (chosen.includes(id)) return chosen.filter((c) => c !== id);
  return chosen.length >= size ? chosen : [...chosen, id].sort();
}
