import { addDays } from "@/lib/day";
import { bestExamPercent, NO_COUNTS } from "@/lib/progress";
import type { DailyCounts, DayKey, ProgressState } from "@/types/progress";

export interface Goal {
  kind: keyof DailyCounts;
  title: string;
  target: number;
  href: string;
}

export const DAILY_GOALS: Goal[] = [
  { kind: "words", title: "Học mới hoặc ôn 10 từ", target: 10, href: "/on-tap" },
  { kind: "characters", title: "Tự viết 3 chữ", target: 3, href: "/hsk" },
  { kind: "games", title: "Chơi 1 ván", target: 1, href: "/tro-choi" },
];

export const GAME_POINTS = 10;
export const ALL_GOALS_POINTS = 30;
const LESSON_PART_POINTS = 10;
export const STORY_POINTS = 10;
const WRITING_POINTS = 2;

export const countsOn = (state: ProgressState, day: DayKey): DailyCounts => state.daily[day] ?? NO_COUNTS;

const reached = (counts: DailyCounts) => DAILY_GOALS.filter((goal) => counts[goal.kind] >= goal.target).length;

export const goalsReached = (state: ProgressState, day: DayKey) => reached(countsOn(state, day));

const sum = (numbers: number[]) => numbers.reduce((total, n) => total + n, 0);

const total = (state: ProgressState, kind: keyof DailyCounts) =>
  sum(Object.values(state.daily).map((counts) => counts[kind]));

const fullDays = (state: ProgressState) =>
  Object.values(state.daily).filter((counts) => reached(counts) === DAILY_GOALS.length).length;

const lessonParts = (state: ProgressState) =>
  sum(Object.values(state.units).map((unit) => unit.completedTabs.length)) + state.foundation.length;

export function countPoints(state: ProgressState): number {
  return (
    total(state, "words") +
    total(state, "characters") * WRITING_POINTS +
    total(state, "games") * GAME_POINTS +
    fullDays(state) * ALL_GOALS_POINTS +
    lessonParts(state) * LESSON_PART_POINTS +
    state.stories.length * STORY_POINTS
  );
}

/** The longest run of days ever, so a badge is not taken away when the current streak ends. */
export function longestStreak(activeDays: readonly DayKey[]): number {
  const days = new Set(activeDays);
  let longest = 0;
  for (const start of days) {
    if (days.has(addDays(start, -1))) continue;
    let length = 1;
    while (days.has(addDays(start, length))) length++;
    longest = Math.max(longest, length);
  }
  return longest;
}

export interface Badge {
  mark: string;
  title: string;
  description: string;
  target: number;
  value: (state: ProgressState) => number;
}

export const EXAM_PASS_PERCENT = 60;

const bestExam = (state: ProgressState) =>
  Math.max(0, ...state.exams.map((exam) => bestExamPercent(state, exam.examId) ?? 0));

/** Values that do not go down with a pause in studying, so a badge stays once earned. */
export const BADGES: Badge[] = [
  { mark: "始", title: "Khởi đầu", description: "Xong 1 phần bài học", target: 1, value: lessonParts },
  {
    mark: "火",
    title: "Giữ lửa",
    description: "Học 7 ngày liền",
    target: 7,
    value: (s) => longestStreak(s.activeDays),
  },
  {
    mark: "月",
    title: "Trọn tháng",
    description: "Học 30 ngày liền",
    target: 30,
    value: (s) => longestStreak(s.activeDays),
  },
  { mark: "满", title: "Trọn vẹn", description: "10 ngày đủ 3 nhiệm vụ", target: 10, value: fullDays },
  {
    mark: "词",
    title: "Vốn từ",
    description: "100 từ trong danh sách ôn",
    target: 100,
    value: (s) => Object.keys(s.cards).length,
  },
  {
    mark: "笔",
    title: "Tay viết",
    description: "Tự viết 50 lượt chữ",
    target: 50,
    value: (s) => total(s, "characters"),
  },
  { mark: "玩", title: "Ham chơi", description: "Chơi 20 ván", target: 20, value: (s) => total(s, "games") },
  {
    mark: "考",
    title: "Đỗ thi thử",
    description: `Đạt ${EXAM_PASS_PERCENT}% một đề thi`,
    target: EXAM_PASS_PERCENT,
    value: bestExam,
  },
];
