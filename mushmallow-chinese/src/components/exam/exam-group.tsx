"use client";

import {
  Glyph,
  isScene,
  optionLetter,
  PrintedLines,
  PrintedText,
  Scene,
  SceneStrip,
} from "@/components/exam/exam-text";
import { CharacterInput, TextInput } from "@/components/exam/writing-inputs";
import { questionNumber, type Answers } from "@/lib/exam";
import { cn } from "@/lib/utils";
import type { ExamGroup as Group, ExamOption, ExamPart, ExamQuestion, ExamSection } from "@/types/exam";

const CHOICE =
  "cursor-pointer rounded-lg border bg-card transition-colors hover:border-primary has-focus-visible:ring-[3px] has-focus-visible:ring-ring/60";
const CHOSEN = "border-primary bg-accent text-accent-foreground ring-1 ring-primary";

const isStatementGroup = ({ lines, questions: [first] }: Group) =>
  !lines && first?.options?.length === 4 && !first.lines.some((line) => line.who === "问");

export function instruction(section: ExamSection["id"], part: ExamPart): string {
  const group = part.groups[0];
  const pictures = [...(group?.bank ?? []), ...(group?.questions[0]?.options ?? [])].some(isScene);
  switch (part.kind) {
    case "pick":
      // The first part of HSK 6 plays passages without a question, each with four statements.
      if (section === "listening" && part.groups.every(isStatementGroup)) return "Nghe rồi chọn câu khớp với nội dung.";
      if (section === "listening") return pictures ? "Nghe rồi chọn hình đúng." : "Nghe rồi chọn đáp án đúng.";
      return "Đọc rồi chọn đáp án đúng.";
    case "bank":
      if (section === "listening") return "Nghe đối thoại rồi chọn hình phù hợp.";
      if (pictures) return "Đọc câu rồi chọn hình phù hợp.";
      return group?.questions[0]?.lines.some((line) => line.hanzi.includes("{}"))
        ? "Chọn từ thích hợp điền vào chỗ trống."
        : "Chọn câu đáp phù hợp với từng câu.";
    case "insert":
      return "Chọn câu thích hợp điền vào từng chỗ trống trong đoạn văn.";
    case "cloze":
      return "Chọn đáp án thích hợp cho từng chỗ trống trong đoạn văn.";
    case "order":
      return "Sắp xếp các đoạn thành một bài: chọn đoạn đứng ở từng vị trí.";
    case "component":
      return "Chọn bộ phận còn thiếu để hoàn thành chữ Hán.";
    case "character":
      return "Nhìn Pinyin, viết chữ Hán vào chỗ trống.";
    case "sentence":
      return "Nhìn hình và dùng từ cho sẵn để viết một câu.";
    case "essay":
      return "Viết đoạn văn theo đề bài.";
  }
}

function Options({
  question,
  chosen,
  onChoose,
}: {
  question: ExamQuestion;
  chosen: number | string | undefined;
  onChoose: (option: number) => void;
}) {
  const options = question.options ?? [];
  const pictures = options.some(isScene);
  return (
    <div
      role="radiogroup"
      aria-label={`Đáp án câu ${questionNumber(question)}`}
      className={pictures ? "grid grid-cols-3 gap-2 sm:gap-3" : "grid gap-2"}
    >
      {options.map((option, i) => (
        <label
          key={i}
          className={cn(
            CHOICE,
            pictures ? "grid grid-cols-1 justify-items-center gap-2 p-3" : "flex min-h-14 items-center gap-3 px-4 py-2",
            chosen === i && CHOSEN,
          )}
        >
          <input
            type="radio"
            name={question.id}
            checked={chosen === i}
            onChange={() => onChoose(i)}
            className="sr-only"
          />
          {isScene(option) && <Scene scene={option} className="h-16 w-full sm:h-24" />}
          <span className="font-semibold">{optionLetter(i)}</span>
          {!isScene(option) && <PrintedText text={option} />}
        </label>
      ))}
    </div>
  );
}

function Bank({ options, used }: { options: ExamOption[]; used: number | undefined }) {
  const pictures = options.some(isScene);
  const short = options.every((option) => !isScene(option) && option.hanzi.length <= 4);
  return (
    <ul
      aria-label="Các lựa chọn"
      className={cn("gap-2", pictures ? "grid grid-cols-3 sm:gap-3" : short ? "flex flex-wrap" : "grid")}
    >
      {options.map((option, i) => (
        <li
          key={i}
          className={cn(
            "rounded-lg border bg-background px-3 py-2",
            pictures ? "grid grid-cols-1 justify-items-center gap-1" : "flex items-center gap-2",
            i === used && "opacity-50",
          )}
        >
          {isScene(option) && <Scene scene={option} className="h-14 w-full sm:h-20" />}
          <span className={cn("font-semibold", !pictures && "text-lg")}>{optionLetter(i)}</span>
          {!isScene(option) && <PrintedText text={option} className="min-w-0" />}
        </li>
      ))}
    </ul>
  );
}

function LetterPicker({
  question,
  count,
  used,
  chosen,
  onChoose,
}: {
  question: ExamQuestion;
  count: number;
  used: number | undefined;
  chosen: number | string | undefined;
  onChoose: (option: number) => void;
}) {
  return (
    <div role="radiogroup" aria-label={`Đáp án câu ${questionNumber(question)}`} className="flex flex-wrap gap-1.5">
      {Array.from({ length: count }, (_, i) =>
        i === used ? null : (
          <label
            key={i}
            className={cn(CHOICE, "grid size-10 place-items-center font-semibold", chosen === i && CHOSEN)}
          >
            <input
              type="radio"
              name={question.id}
              checked={chosen === i}
              onChange={() => onChoose(i)}
              className="sr-only"
            />
            {optionLetter(i)}
          </label>
        ),
      )}
    </div>
  );
}

/** One screen of the paper: a question, or several that share a text or a set of options. */
export function ExamGroup({
  section,
  part,
  group,
  answers,
  playing,
  onAnswer,
}: {
  section: ExamSection["id"];
  part: ExamPart;
  group: Group;
  answers: Answers;
  /** The question being read aloud. */
  playing: string | null;
  onAnswer: (questionId: string, answer: number | string) => void;
}) {
  // What is heard must not be readable.
  const printed = section !== "listening";
  const { bank, example } = group;
  const passageBlanks =
    part.kind === "insert" || part.kind === "cloze" ? group.questions.map(questionNumber) : undefined;

  return (
    <div className="grid gap-6">
      {printed && group.lines && <PrintedLines lines={group.lines} blanks={passageBlanks} />}
      {bank && <Bank options={bank} used={example?.answer} />}
      {example && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-muted px-4 py-3 text-muted-foreground">
          <span className="font-semibold">Ví dụ</span>
          {example.glyph && <Glyph glyph={example.glyph} />}
          <PrintedLines lines={example.lines} />
          <span className="font-semibold text-foreground">Đáp án: {optionLetter(example.answer)}</span>
        </div>
      )}
      {group.questions.map((question, i) => {
        const value = answers[question.id];
        const choose = (answer: number | string) => onAnswer(question.id, answer);
        const text = typeof value === "string" ? value : "";
        return (
          <div
            key={question.id}
            id={question.id}
            className={cn(
              "scroll-my-36 rounded-lg",
              bank && "border-t pt-4",
              playing === question.id && group.questions.length > 1 && "bg-accent p-3",
            )}
          >
            <p className="mb-2 font-semibold tabular-nums">
              Câu {questionNumber(question)}
              {part.kind === "order" && `: đoạn thứ ${i + 1}`}
            </p>
            <div className="grid grid-cols-1 gap-4">
              {question.glyph && (
                <div className="flex items-center gap-4">
                  <Glyph glyph={question.glyph} />
                  <PrintedLines
                    lines={question.lines.map(({ pinyin, ...line }) => maskGlyph(line, pinyin, question))}
                  />
                </div>
              )}
              {printed && !question.glyph && question.lines.length > 0 && (
                <PrintedLines lines={question.lines} blanks={question.hint ? [question.hint] : undefined} />
              )}
              {question.scene && (
                <div className="flex flex-wrap items-center gap-6">
                  <Scene scene={question.scene} className="h-32 max-w-full rounded-lg border bg-background px-6 py-4" />
                  {question.word && <PrintedText text={question.word} className="text-2xl" />}
                </div>
              )}
              {question.scenes && <SceneStrip scenes={question.scenes} />}
              {question.options && <Options question={question} chosen={value} onChoose={choose} />}
              {bank && (
                <LetterPicker
                  question={question}
                  count={bank.length}
                  used={example?.answer}
                  chosen={value}
                  onChoose={choose}
                />
              )}
              {part.kind === "character" && (
                <CharacterInput
                  id={`${question.id}-input`}
                  answer={String(question.answer)}
                  value={text}
                  onChange={choose}
                />
              )}
              {(part.kind === "sentence" || part.kind === "essay") && (
                <TextInput
                  label={`Bài viết câu ${questionNumber(question)}`}
                  value={text}
                  minChars={question.minChars}
                  onChange={choose}
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** The word around an incomplete character is printed without that character. */
function maskGlyph(line: { hanzi: string; vi: string }, pinyin: string | undefined, question: ExamQuestion) {
  return { ...line, pinyin, hanzi: line.hanzi.replace(question.glyph?.char ?? "", "{}") };
}
