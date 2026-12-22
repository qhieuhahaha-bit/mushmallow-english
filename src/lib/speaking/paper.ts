/** Builds the question list of a mock test or examiner conversation (pure). */
import type { PaperPrompt } from "./content";

export interface Step {
  part: 1 | 2 | 3;
  /** Null: the AI examiner writes it from the conversation so far. */
  question: string | null;
  cueCard: string[];
  topic: string;
  /** Seconds to prepare before speaking. */
  prep: number;
  /** Speaking stops after this many seconds. */
  limit: number;
}

export const LIMITS = { 1: 40, 2: 120, 3: 75 } as const;
export const PREP_S = 60;

const pick = <T>(list: T[], random: () => number): T => list[Math.floor(random() * list.length)];

/** One cue card, a Part 3 set on a related topic where there is one, and two Part 1 topics. */
export function choosePrompts(all: PaperPrompt[], random: () => number = Math.random) {
  const of = (part: number) => all.filter((p) => p.part === part);
  const part2 = pick(of(2), random);
  const related = of(3).filter((p) => p.topics.some((t) => part2.topics.includes(t)));
  const part3 = pick(related.length ? related : of(3), random);
  const first = pick(of(1), random);
  const second = pick(of(1).filter((p) => p.slug !== first.slug), random);
  return { part1: [first, second], part2, part3 };
}

type Chosen = ReturnType<typeof choosePrompts>;

/** Fixed questions from the bank. */
export function mockPaper({ part1, part2, part3 }: Chosen): Step[] {
  return [
    ...part1.flatMap((p) => p.questions.slice(0, 3).map((q) => step(1, q, p.title))),
    { part: 2, question: part2.text, cueCard: part2.cueCard, topic: part2.title, prep: PREP_S, limit: LIMITS[2] },
    ...part3.questions.slice(0, 4).map((q) => step(3, q, part3.title)),
  ];
}

/** Opening question and cue card from the bank; every follow-up is written during the conversation. */
export function examinerPaper({ part1, part2, part3 }: Chosen): Step[] {
  return [
    step(1, part1[0].questions[0], part1[0].title),
    ...[1, 2, 3].map(() => step(1, null, part1[0].title)),
    { part: 2, question: part2.text, cueCard: part2.cueCard, topic: part2.title, prep: PREP_S, limit: LIMITS[2] },
    { ...step(2, null, part2.title), limit: 40 },
    ...[1, 2, 3, 4].map(() => step(3, null, part3.title)),
  ];
}

const step = (part: 1 | 2 | 3, question: string | null, topic: string): Step => ({
  part,
  question,
  cueCard: [],
  topic,
  prep: 0,
  limit: LIMITS[part],
});
