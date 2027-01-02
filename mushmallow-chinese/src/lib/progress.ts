import { FOUNDATION_SECTIONS, sectionHref } from "@/data/foundation/sections";
import { levelName } from "@/data/hsk-levels";
import { addDays, todayKey } from "@/lib/day";
import { toPercent } from "@/lib/exam";
import { unitHref } from "@/lib/routes";
import { reviewCard } from "@/lib/srs";
import { createPersistentStore, useStoredValue } from "@/lib/storage";
import type { FoundationSectionId, HskLevel, Stage, UnitOutline } from "@/types/content";
import type {
  DailyCounts,
  DayKey,
  ExamAttempt,
  GameId,
  LessonTab,
  Mistake,
  ProgressState,
  SrsCard,
  SrsRating,
  UnitProgress,
} from "@/types/progress";

/** A word counts as known once the learner still remembers it after three weeks. */
export const KNOWN_INTERVAL_DAYS = 21;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

export function parseProgress(saved: unknown): ProgressState {
  const value = isRecord(saved) ? saved : {};
  const isCard = (card: unknown) =>
    isRecord(card) &&
    typeof card.wordId === "string" &&
    typeof card.due === "string" &&
    [card.intervalDays, card.ease, card.repetitions, card.lapses].every(Number.isFinite);
  const isExam = (exam: unknown) =>
    isRecord(exam) && typeof exam.examId === "string" && [exam.correct, exam.total].every(Number.isFinite);
  const isDay = (day: unknown) => isRecord(day) && [day.words, day.characters, day.games].every(Number.isFinite);
  const isUnit = (unit: unknown) => isRecord(unit) && Array.isArray(unit.completedTabs);
  const entries = (record: unknown, valid: (v: unknown) => boolean) =>
    Object.fromEntries(Object.entries(isRecord(record) ? record : {}).filter(([, v]) => valid(v)));

  return {
    version: 1,
    lastPath: typeof value.lastPath === "string" ? value.lastPath : null,
    ...(typeof value.lastPathAt === "string" && { lastPathAt: value.lastPathAt }),
    foundation: FOUNDATION_SECTIONS.map((s) => s.id).filter((id) => list(value.foundation).includes(id)),
    foundationChangedAt: entries(value.foundationChangedAt, (at) => typeof at === "string"),
    units: entries(value.units, isUnit) as Record<string, UnitProgress>,
    cards: entries(value.cards, isCard) as Record<string, SrsCard>,
    activeDays: list(value.activeDays).filter((d): d is DayKey => typeof d === "string"),
    exams: list(value.exams).filter(isExam) as ExamAttempt[],
    daily: entries(value.daily, isDay) as Record<DayKey, DailyCounts>,
    bestGames: entries(value.bestGames, Number.isFinite),
    mistakes: entries(
      value.mistakes,
      (m) => isRecord(m) && typeof m.open === "boolean" && typeof m.at === "string",
    ) as Record<string, Mistake>,
    stories: list(value.stories).filter((id): id is string => typeof id === "string"),
  };
}

export const progressStore = createPersistentStore("mushmallow-chinese:progress", parseProgress);

/** null until hydrated. */
export function useProgress(): ProgressState | null {
  return useStoredValue(progressStore);
}

function withActivity(state: ProgressState, today: DayKey): ProgressState {
  return state.activeDays.includes(today) ? state : { ...state, activeDays: [...state.activeDays, today] };
}

export const NO_COUNTS: DailyCounts = { words: 0, characters: 0, games: 0 };

function withCount(state: ProgressState, kind: keyof DailyCounts, amount: number, today: DayKey): ProgressState {
  const day = state.daily[today] ?? NO_COUNTS;
  const daily = amount > 0 ? { ...state.daily, [today]: { ...day, [kind]: day[kind] + amount } } : state.daily;
  return withActivity({ ...state, daily }, today);
}

const now = () => new Date().toISOString();

/** Count today towards the streak. Call it for any real learning action. */
export function recordActivity() {
  const today = todayKey();
  if (!progressStore.get().activeDays.includes(today)) progressStore.set((s) => withActivity(s, today));
}

export function rememberPath(path: string) {
  if (progressStore.get().lastPath !== path) progressStore.set((s) => ({ ...s, lastPath: path, lastPathAt: now() }));
}

export function setSectionDone(id: FoundationSectionId, done: boolean) {
  progressStore.set((s) => {
    const rest = s.foundation.filter((other) => other !== id);
    const foundation = done ? [...rest, id] : rest;
    const next = { ...s, foundation, foundationChangedAt: { ...s.foundationChangedAt, [id]: now() } };
    return done ? withActivity(next, todayKey()) : next;
  });
}

export const LESSON_TABS: LessonTab[] = ["words", "writing", "grammar", "practice"];

const NEW_UNIT: UnitProgress = { lastTab: "words", completedTabs: [], bestScore: null };

function updateUnit(state: ProgressState, id: string, change: Partial<UnitProgress>): ProgressState {
  return { ...state, units: { ...state.units, [id]: { ...NEW_UNIT, ...state.units[id], ...change } } };
}

function withTabDone(state: ProgressState, id: string, tab: LessonTab): ProgressState {
  const done = state.units[id]?.completedTabs ?? [];
  return done.includes(tab) ? state : updateUnit(state, id, { completedTabs: [...done, tab] });
}

export const isUnitDone = (progress: UnitProgress | undefined) =>
  LESSON_TABS.every((tab) => progress?.completedTabs.includes(tab));

export function openTab(unitId: string, tab: LessonTab) {
  progressStore.set((s) => updateUnit(s, unitId, { lastTab: tab, openedAt: now() }));
}

/** New words are due at once, so they appear in today's review. */
export function addCards(state: ProgressState, wordIds: readonly string[], today: DayKey): ProgressState {
  const cards = { ...state.cards };
  for (const wordId of wordIds) {
    cards[wordId] ??= {
      wordId,
      ease: 2.5,
      intervalDays: 0,
      repetitions: 0,
      lapses: 0,
      due: today,
      lastReviewed: null,
    };
  }
  return { ...state, cards };
}

function withNewWords(state: ProgressState, wordIds: readonly string[], today: DayKey): ProgressState {
  const added = wordIds.filter((id) => !state.cards[id]).length;
  return withCount(addCards(state, wordIds, today), "words", added, today);
}

export function finishWords(unitId: string, wordIds: readonly string[]) {
  const today = todayKey();
  progressStore.set((s) => withNewWords(withTabDone(s, unitId, "words"), wordIds, today));
}

/** Extra words only enter the review list when the learner asks for them. */
export function addExtraWords(wordIds: readonly string[]) {
  const today = todayKey();
  progressStore.set((s) => withNewWords(s, wordIds, today));
}

export function finishTab(unitId: string, tab: LessonTab) {
  progressStore.set((s) => withActivity(withTabDone(s, unitId, tab), todayKey()));
}

export function recordPractice(unitId: string, score: number) {
  progressStore.set((s) => {
    const best = Math.max(score, s.units[unitId]?.bestScore ?? 0);
    return withActivity(updateUnit(withTabDone(s, unitId, "practice"), unitId, { bestScore: best }), todayKey());
  });
}

export function recordReview(wordId: string, rating: SrsRating) {
  const today = todayKey();
  progressStore.set((s) => {
    const card = s.cards[wordId];
    if (!card) return s;
    const reviewed = { ...reviewCard(card, rating, today), lastReviewed: now() };
    const next = { ...s, cards: { ...s.cards, [wordId]: reviewed } };
    return withCount(next, "words", rating === "again" ? 0 : 1, today);
  });
}

/** A character written from memory. */
export function recordWriting() {
  progressStore.set((s) => withCount(s, "characters", 1, todayKey()));
}

export function recordGame(game: GameId, score: number) {
  progressStore.set((s) => {
    const bestGames = { ...s.bestGames, [game]: Math.max(score, s.bestGames[game] ?? 0) };
    return withCount({ ...s, bestGames }, "games", 1, todayKey());
  });
}

export function recordStory(chapterId: string) {
  progressStore.set((s) =>
    withActivity(s.stories.includes(chapterId) ? s : { ...s, stories: [...s.stories, chapterId] }, todayKey()),
  );
}

/** Wrong answers open a question in the notebook of mistakes; a right one settles it. */
export function withAnswers(
  state: ProgressState,
  answers: readonly { id: string; right: boolean }[],
  at: string,
): ProgressState {
  const changed = answers.filter(({ id, right }) => !right || state.mistakes[id]?.open);
  if (changed.length === 0) return state;
  const mistakes = Object.fromEntries(changed.map(({ id, right }) => [id, { open: !right, at }]));
  return { ...state, mistakes: { ...state.mistakes, ...mistakes } };
}

export function recordAnswers(answers: readonly { id: string; right: boolean }[]) {
  progressStore.set((s) => withActivity(withAnswers(s, answers, now()), todayKey()));
}

/** Ids of the questions still to get right, the latest mistake first. */
export const openMistakes = (state: ProgressState): string[] =>
  Object.entries(state.mistakes)
    .filter(([, mistake]) => mistake.open)
    .sort(([, a], [, b]) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
    .map(([id]) => id);

/** Saving the same sitting again replaces it: two tabs can finish it, and marking the writing changes the score. */
export function recordExam(attempt: ExamAttempt) {
  progressStore.set((s) => {
    const others = s.exams.filter((e) => e.examId !== attempt.examId || e.finishedAt !== attempt.finishedAt);
    return withActivity({ ...s, exams: [...others, { ...attempt, savedAt: now() }] }, todayKey());
  });
}

export function bestExamPercent(state: ProgressState, examId: string): number | null {
  const scores = state.exams.filter((e) => e.examId === examId && e.total > 0).map(toPercent);
  return scores.length > 0 ? Math.max(...scores) : null;
}

/** Days studied in a row. Today not being studied yet does not break the streak until the day is over. */
export function countStreak(activeDays: readonly DayKey[], today: DayKey): number {
  const days = new Set(activeDays);
  let day = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(day)) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

export function countKnown(state: ProgressState): number {
  return Object.values(state.cards).filter((card) => card.intervalDays >= KNOWN_INTERVAL_DAYS).length;
}

export function countDue(state: ProgressState, today: DayKey): number {
  return Object.values(state.cards).filter((card) => card.due <= today).length;
}

/** Word ids start with their level, e.g. "hsk1-ni-hao". */
function countStudied(state: ProgressState, level: HskLevel): number {
  return Object.keys(state.cards).filter((id) => id.startsWith(`hsk${level}-`)).length;
}

export interface StageProgress {
  done: number;
  total: number;
  unit: "phần" | "từ";
}

export function stageProgress(state: ProgressState, stage: Stage): StageProgress {
  if (stage.level === null) {
    return { done: state.foundation.length, total: FOUNDATION_SECTIONS.length, unit: "phần" };
  }
  return { done: countStudied(state, stage.level), total: stage.newWords ?? 0, unit: "từ" };
}

export interface NextStep {
  href: string;
  title: string;
  summary: string;
  mark: string;
}

/**
 * The lesson opened last if it is unfinished, then the next unfinished one after it, then the first
 * unfinished one. Someone who starts at HSK 2 is therefore not sent back to the beginning.
 */
export function nextStep(state: ProgressState, units: readonly UnitOutline[]): NextStep {
  const steps = [
    ...FOUNDATION_SECTIONS.map(({ id, title, summary, mark }) => ({
      href: sectionHref(id),
      title,
      summary,
      mark,
      done: state.foundation.includes(id),
    })),
    ...units.map((unit) => ({
      href: unitHref(unit),
      title: `${levelName(unit.level)}, bài ${unit.order}: ${unit.title}`,
      summary: unit.description,
      mark: unit.mark,
      done: isUnitDone(state.units[unit.id]),
    })),
  ];
  const last = steps.findIndex((step) => step.href === state.lastPath);
  const next = steps.slice(Math.max(last, 0)).find((step) => !step.done) ?? steps.find((step) => !step.done);
  return next ?? { href: "/hsk", title: "Đã học hết các bài", summary: "Xem lại bài cũ ở bất kỳ cấp nào.", mark: "好" };
}
