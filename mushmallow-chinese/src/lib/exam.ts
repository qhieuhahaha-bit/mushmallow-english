import { levelName } from "@/data/hsk-levels";
import type { ExamPart, ExamQuestion, ExamSection, MockExam } from "@/types/exam";

/** Our own yardstick: 60% was enough on the previous HSK. */
export const PASS_PERCENT = 60;

export const SECTION_TITLES: Record<ExamSection["id"], string> = {
  listening: "Nghe hiểu",
  reading: "Đọc hiểu",
  writing: "Viết",
  translation: "Dịch",
  speaking: "Nói",
};

/** By question id: the chosen option index, or the text that was written. */
export type Answers = Readonly<Record<string, number | string>>;
/** The learner's own verdict on free writing, by question id. */
export type Marks = Readonly<Record<string, boolean>>;

export interface Score {
  correct: number;
  total: number;
}

export const paperNumber = (exam: Pick<MockExam, "id">) => Number(exam.id.split("-").at(-1));

/** Last part of the page address: "1" for the first paper of HSK 1, "1-2" for the second. */
export const examSlug = (exam: Pick<MockExam, "id" | "level">) =>
  paperNumber(exam) === 1 ? String(exam.level) : `${exam.level}-${paperNumber(exam)}`;

export const examTitle = (exam: Pick<MockExam, "id" | "level">) => `${levelName(exam.level)}, đề ${paperNumber(exam)}`;

export const partQuestions = (part: ExamPart) => part.groups.flatMap((group) => group.questions);
export const sectionQuestions = (section: ExamSection) => section.parts.flatMap(partQuestions);

/** Position in the whole paper, taken from the id so it stays right when listening is left out. */
export const questionNumber = (question: ExamQuestion) => Number(question.id.slice(-2));

export const isAnswered = (question: ExamQuestion, answers: Answers) =>
  String(answers[question.id] ?? "").trim() !== "";

const bare = (text: string) => text.replace(/[\s\p{P}]/gu, "");

/** null: free writing that still has to be marked by the learner. */
export function isCorrect(question: ExamQuestion, answers: Answers, marks: Marks): boolean | null {
  if (!isAnswered(question, answers)) return false;
  const given = answers[question.id];
  if (question.answer === null) {
    const known = question.maxChars ? [question.sample?.hanzi ?? "", ...(question.accept ?? [])] : [];
    return known.map(bare).includes(bare(String(given))) || (marks[question.id] ?? null);
  }
  return (typeof given === "string" ? given.trim() : given) === question.answer;
}

/** Writing that is not marked yet counts neither for nor against. */
export function scoreQuestions(questions: readonly ExamQuestion[], answers: Answers, marks: Marks): Score {
  const results = questions.map((question) => isCorrect(question, answers, marks)).filter((r) => r !== null);
  return { correct: results.filter(Boolean).length, total: results.length };
}

export const toPercent = ({ correct, total }: Score) => (total === 0 ? 0 : Math.round((correct / total) * 100));

export const totalMinutes = (sections: MockExam["sections"]) => sections.reduce((sum, s) => sum + s.minutes, 0);

export function formatClock(milliseconds: number): string {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Put the answers into the blanks of a text: `{}` or `{0}` takes the first one, `{1}` the second. */
export const fillBlanks = (text: string, answers: readonly string[]) =>
  text.replace(/\{(\d?)\}/g, (blank, index: string) => answers[Number(index)] ?? blank);

/** Length of a text as HSK counts it: every character and punctuation mark, but no spaces. */
export const countChars = (text: string) => [...text.replace(/\s/g, "")].length;
