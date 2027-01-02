"use client";

import { ListenButton } from "@/components/chinese/listen-button";
import { ExamChart } from "@/components/exam/exam-chart";
import {
  Glyph,
  isScene,
  optionLetter,
  PrintedLines,
  PrintedText,
  Scene,
  SceneStrip,
} from "@/components/exam/exam-text";
import { SpeakAnswer } from "@/components/exam/speak-answer";
import { CharacterInput, TextInput } from "@/components/exam/writing-inputs";
import { questionNumber, type Answers } from "@/lib/exam";
import { useVoiceStatus } from "@/lib/speech";
import { cn } from "@/lib/utils";
import type { ExamGroup as Group, ExamLine, ExamOption, ExamPart, ExamQuestion, ExamSection } from "@/types/exam";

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
      if (section === "listening" && part.groups.some((g) => g.questions.some((q) => q.maxChars)))
        return "Nghe rồi chọn hoặc điền đáp án đúng.";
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
      return `Sắp xếp các đoạn thành một bài: chọn đoạn đứng ở từng vị trí.${group?.fixed ? " Có một đoạn thừa." : ""}`;
    case "component":
      return "Chọn bộ phận còn thiếu để hoàn thành chữ Hán.";
    case "character":
      return "Nhìn Pinyin, viết chữ Hán vào chỗ trống.";
    case "sentence":
      return "Nhìn hình và dùng từ cho sẵn để viết một câu.";
    case "essay":
      return part.groups.some((g) => g.questions.some((q) => q.chart))
        ? "Tả và phân tích biểu đồ. Nên viết trong 15 phút."
        : "Viết đoạn văn theo đề bài.";
    case "judge":
      return "Nghe rồi xét từng câu có khớp với nội dung không.";
    case "short":
      return "Đọc rồi trả lời ngắn, mỗi câu không quá 10 chữ.";
    case "translate":
      return "Dịch đoạn văn sang tiếng Trung.";
    case "speak":
      return section === "translation"
        ? "Đọc đoạn văn rồi dịch nói sang tiếng Trung."
        : group?.heard
          ? "Nghe rồi trả lời bằng lời nói."
          : "Đọc tài liệu rồi nói theo yêu cầu.";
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

/** Lines to listen to, or printed when this device cannot read them aloud. */
function HeardLines({ lines, label }: { lines: ExamLine[]; label: string }) {
  const voice = useVoiceStatus();
  if (voice === "missing" || voice === "unsupported") return <PrintedLines lines={lines} />;
  return (
    <div>
      <ListenButton lines={lines.map(({ hanzi, who }) => ({ text: hanzi, speaker: who }))} label={label} />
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
  only,
  onAnswer,
}: {
  section: ExamSection["id"];
  part: ExamPart;
  group: Group;
  answers: Answers;
  /** The question being read aloud. */
  playing: string | null;
  /** Show this question alone; the others still number the blanks and places. */
  only?: string;
  onAnswer: (questionId: string, answer: number | string) => void;
}) {
  // What is heard must not be readable.
  const printed = section !== "listening";
  const { bank, example, fixed, heard } = group;
  const used = example?.answer ?? fixed?.option;
  // On a wide screen a shared text stays on the left while its questions scroll on the right.
  const beside = printed && !heard && Boolean(group.lines);
  const passageBlanks = group.questions.map(questionNumber);

  return (
    <div className={cn("grid gap-6", beside && "lg:grid-cols-2 lg:items-start")}>
      {heard && group.lines && <HeardLines lines={group.lines} label="Nghe tài liệu" />}
      {beside && group.lines && (
        <div className="lg:sticky lg:top-32 lg:max-h-[calc(100dvh-10rem)] lg:overflow-y-auto">
          <PrintedLines lines={group.lines} blanks={passageBlanks} />
        </div>
      )}
      <div className="grid min-w-0 gap-6">
        {bank && <Bank options={bank} used={used} />}
        {fixed && (
          <p className="rounded-lg bg-muted px-4 py-3 font-medium">
            Đoạn {optionLetter(fixed.option)} đứng sẵn ở vị trí thứ {fixed.place}.
          </p>
        )}
        {example && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-muted px-4 py-3 text-muted-foreground">
            <span className="font-semibold">Ví dụ</span>
            {example.glyph && <Glyph glyph={example.glyph} />}
            <PrintedLines lines={example.lines} />
            <span className="font-semibold text-foreground">Đáp án: {optionLetter(example.answer)}</span>
          </div>
        )}
        {group.questions.map((question, i) => {
          if (only !== undefined && question.id !== only) return null;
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
                {part.kind === "order" && `: đoạn thứ ${fixed && i + 1 >= fixed.place ? i + 2 : i + 1}`}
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
                {heard && question.lines.length > 0 && <HeardLines lines={question.lines} label="Nghe câu hỏi" />}
                {question.prompt && <PrintedText text={question.prompt} />}
                {question.source && <p className="max-w-prose text-lg leading-relaxed">{question.source}</p>}
                {question.chart && <ExamChart chart={question.chart} />}
                {printed && !heard && !question.glyph && question.lines.length > 0 && (
                  <PrintedLines lines={question.lines} blanks={question.hint ? [question.hint] : undefined} />
                )}
                {question.scene && (
                  <div className="flex flex-wrap items-center gap-6">
                    <Scene
                      scene={question.scene}
                      className="h-32 max-w-full rounded-lg border bg-background px-6 py-4"
                    />
                    {question.word && <PrintedText text={question.word} className="text-2xl" />}
                  </div>
                )}
                {question.scenes && <SceneStrip scenes={question.scenes} />}
                {question.options && <Options question={question} chosen={value} onChoose={choose} />}
                {bank && (
                  <LetterPicker question={question} count={bank.length} used={used} chosen={value} onChoose={choose} />
                )}
                {part.kind === "character" && (
                  <CharacterInput
                    id={`${question.id}-input`}
                    answer={String(question.answer)}
                    value={text}
                    onChange={choose}
                  />
                )}
                {part.kind === "speak" && (
                  <SpeakAnswer
                    questionId={question.id}
                    seconds={question.seconds ?? 60}
                    answered={text !== ""}
                    onChange={choose}
                  />
                )}
                {(question.maxChars || ["sentence", "essay", "translate"].includes(part.kind)) && (
                  <TextInput
                    label={`Bài viết câu ${questionNumber(question)}`}
                    value={text}
                    minChars={question.minChars}
                    maxChars={question.maxChars}
                    onChange={choose}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** The word around an incomplete character is printed without that character. */
function maskGlyph(line: { hanzi: string; vi: string }, pinyin: string | undefined, question: ExamQuestion) {
  return { ...line, pinyin, hanzi: line.hanzi.replace(question.glyph?.char ?? "", "{}") };
}
