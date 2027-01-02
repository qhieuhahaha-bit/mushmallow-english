import { getUnits } from "@/data";
import { EXAMS } from "@/data/exams";
import { HANDBOOK } from "@/data/handbook";
import { HSK_LEVELS, levelName } from "@/data/hsk-levels";
import { examSlug, examTitle } from "@/lib/exam";
import { makeChoice, makeOrdering, type Question } from "@/lib/practice";
import { handbookHref, unitHref } from "@/lib/routes";
import type { ExamGroup, ExamPart, ExamQuestion, ExamSection, MockExam } from "@/types/exam";
import type { HandbookQuestion } from "@/types/handbook";

export type SavedQuestion = {
  id: string;
  /** The lesson, guide or paper it comes from. */
  source: string;
  href: string;
} & (
  | { kind: "practice"; needsVoice: boolean; build: (random: () => number) => Question }
  | { kind: "quiz"; question: HandbookQuestion }
  | {
      kind: "exam";
      exam: MockExam;
      section: ExamSection;
      part: ExamPart;
      group: ExamGroup;
      question: ExamQuestion;
    }
);

function* practiceQuestions(): Generator<SavedQuestion> {
  for (const unit of HSK_LEVELS.flatMap(getUnits)) {
    const from = { source: `${levelName(unit.level)}, bài ${unit.order}: ${unit.title}`, href: unitHref(unit) };
    const pools = [
      [unit.words, unit.words],
      [unit.extra, [...unit.extra, ...unit.words]],
    ] as const;
    for (const [asked, pool] of pools) {
      for (const word of asked) {
        for (const type of ["meaning", "listening"] as const) {
          const build = (random: () => number) => makeChoice(type, word, pool, random);
          yield { ...from, id: `${type}-${word.id}`, kind: "practice", needsVoice: type === "listening", build };
        }
      }
    }
    for (const exercise of unit.ordering) {
      const build = (random: () => number) => makeOrdering(exercise, random);
      yield { ...from, id: exercise.id, kind: "practice", needsVoice: false, build };
    }
  }
}

function* quizQuestions(): Generator<SavedQuestion> {
  for (const guide of HANDBOOK) {
    for (const question of guide.quiz ?? []) {
      yield { id: question.id, source: guide.title, href: handbookHref(guide.id), kind: "quiz", question };
    }
  }
}

function* examQuestions(): Generator<SavedQuestion> {
  for (const exam of EXAMS) {
    const from = { source: `Thi thử ${examTitle(exam)}`, href: `/thi-thu/${examSlug(exam)}` };
    for (const section of exam.sections) {
      for (const part of section.parts) {
        for (const group of part.groups) {
          for (const question of group.questions) {
            yield { ...from, id: question.id, kind: "exam", exam, section, part, group, question };
          }
        }
      }
    }
  }
}

/**
 * Every question the app asks, by the id used in the notebook of mistakes. Load it with `import()` from
 * client code, since it holds all the content.
 */
export const QUESTIONS: ReadonlyMap<string, SavedQuestion> = new Map(
  [...practiceQuestions(), ...quizQuestions(), ...examQuestions()].map((question) => [question.id, question] as const),
);
