"use client";

import { useState } from "react";
import { Check, PencilLine, RotateCcw, X } from "lucide-react";

import { ListenButton } from "@/components/chinese/listen-button";
import { SpeakButton } from "@/components/chinese/speak-button";
import { ExamChart } from "@/components/exam/exam-chart";
import { Glyph, Hanzi, isScene, optionLetter, PrintedText, Scene, SceneStrip } from "@/components/exam/exam-text";
import { Playback } from "@/components/exam/speak-answer";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  countChars,
  fillBlanks,
  isAnswered,
  isCorrect,
  PASS_PERCENT,
  questionNumber,
  scoreQuestions,
  SECTION_TITLES,
  sectionQuestions,
  toPercent,
} from "@/lib/exam";
import { closeExam, markWriting, runSections, scoreRun, type ExamRun } from "@/lib/exam-run";
import { cn } from "@/lib/utils";
import type { ExamGroup, ExamLine, ExamOption, ExamQuestion, ExamText, MockExam } from "@/types/exam";

/** Chrome cuts a single reading off after about 15 seconds, so longer texts are read sentence by sentence. */
const LONG_TEXT = 60;

type Answered = Pick<ExamRun, "answers" | "marks">;

/** Text with translation and audio, its blanks filled in. */
function ReadText({ lines, fills }: { lines: ExamLine[]; fills: ExamText[] }) {
  const hanzi = (line: ExamText) =>
    fillBlanks(
      line.hanzi,
      fills.map((f) => f.hanzi),
    );
  const text = lines.map(hanzi).join("");
  const long = text.length > LONG_TEXT;
  return (
    <div className={long ? "grid justify-items-start gap-3" : "flex items-start gap-3"}>
      {long ? (
        <ListenButton lines={lines.map((line) => ({ text: hanzi(line), speaker: line.who }))} label="Nghe lại" />
      ) : (
        <SpeakButton text={text} label="Nghe lại" />
      )}
      <div className="grid min-w-0 gap-2">
        {lines.map((line, i) => (
          <div key={i} className={cn(line.who === "问" && "font-medium")}>
            <p lang="zh-CN" className="text-lg leading-relaxed">
              {line.who && `${line.who === "问" ? "问" : line.who}：`}
              <Hanzi text={line.hanzi} blanks={fills.map((f) => f.hanzi)} />
            </p>
            {line.pinyin && (
              <p lang="zh-Latn-pinyin" className="text-primary">
                {fillBlanks(
                  line.pinyin,
                  fills.map((f) => f.pinyin ?? f.hanzi),
                )}
              </p>
            )}
            {line.vi && (
              <p className="font-normal text-muted-foreground">
                {fillBlanks(
                  line.vi,
                  fills.map((f) => f.vi),
                )}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function OptionChip({
  option,
  index,
  right,
  chosen,
}: {
  option: ExamOption;
  index: number;
  right: boolean;
  chosen: boolean;
}) {
  return (
    <li
      className={cn(
        "flex items-center gap-2 rounded-lg border px-3 py-1.5",
        right && "border-primary bg-accent text-accent-foreground",
        chosen && !right && "border-seal text-seal",
      )}
    >
      <span className="font-semibold">{optionLetter(index)}</span>
      {isScene(option) ? (
        <Scene scene={option} className="h-10" />
      ) : (
        <span>
          <span lang="zh-CN">{option.hanzi}</span>
          {option.vi && <span className="text-sm"> ({option.vi})</span>}
        </span>
      )}
      {right && <Check className="size-4 shrink-0" aria-label="đáp án đúng" />}
      {chosen && !right && <X className="size-4 shrink-0" aria-label="bạn chọn" />}
    </li>
  );
}

function WritingReview({ exam, run, question }: { exam: MockExam; run: Answered; question: ExamQuestion }) {
  const text = String(run.answers[question.id] ?? "").trim();
  const passed = run.marks[question.id];
  const recognised = question.maxChars !== undefined && passed === undefined && isCorrect(question, run.answers, {});
  return (
    <div className="grid grid-cols-1 gap-4">
      {question.scenes && <SceneStrip scenes={question.scenes} />}
      {question.scene && (
        <div className="flex items-center gap-4">
          <Scene scene={question.scene} className="h-20 min-w-0" />
          {question.word && <PrintedText text={question.word} />}
        </div>
      )}
      <div>
        <h4 className="font-semibold">Bài của bạn</h4>
        {text && question.seconds ? (
          <Playback questionId={question.id} />
        ) : (
          <p lang="zh-CN" className="text-lg leading-relaxed whitespace-pre-wrap">
            {text || "–"}
          </p>
        )}
        {text && question.word && !text.includes(question.word.hanzi) && (
          <p className="text-seal">
            Câu chưa có từ <span lang="zh-CN">{question.word.hanzi}</span>.
          </p>
        )}
        {text && question.minChars && (
          <p className={countChars(text) < question.minChars ? "text-seal" : "text-muted-foreground"}>
            {countChars(text)} chữ, đề yêu cầu ít nhất {question.minChars}.
          </p>
        )}
      </div>
      {question.sample && (
        <div>
          <h4 className="mb-1 font-semibold">Bài tham khảo</h4>
          <ReadText lines={[question.sample]} fills={[]} />
        </div>
      )}
      {text && !recognised && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Tự chấm">
          <span>So với bài tham khảo, bài của bạn:</span>
          <Button
            size="sm"
            variant={passed === true ? "default" : "outline"}
            aria-pressed={passed === true}
            onClick={() => markWriting(exam, question.id, true)}
          >
            Đạt
          </Button>
          <Button
            size="sm"
            variant={passed === false ? "default" : "outline"}
            aria-pressed={passed === false}
            onClick={() => markWriting(exam, question.id, false)}
          >
            Chưa đạt
          </Button>
        </div>
      )}
    </div>
  );
}

export function QuestionReview({
  exam,
  run,
  group,
  question,
}: {
  exam: MockExam;
  run: Answered;
  group: ExamGroup;
  question: ExamQuestion;
}) {
  const result = isCorrect(question, run.answers, run.marks);
  const given = run.answers[question.id];
  const options = question.options ?? group.bank ?? [];
  const right = typeof question.answer === "number" ? options[question.answer] : undefined;
  const fills: ExamText[] =
    typeof question.answer === "string"
      ? [{ hanzi: question.answer, pinyin: question.hint, vi: "" }]
      : right && !isScene(right)
        ? [right]
        : [];
  const Icon = result === null ? PencilLine : result ? Check : X;
  return (
    <div>
      <p
        className={cn("mb-3 flex items-center gap-1.5 font-semibold", result === false ? "text-seal" : "text-primary")}
      >
        <Icon className="size-4" aria-hidden />
        Câu {questionNumber(question)}:{" "}
        {result === null ? "cần bạn tự chấm" : result ? "đúng" : isAnswered(question, run.answers) ? "sai" : "chưa làm"}
      </p>
      <div className="grid grid-cols-1 gap-3">
        {question.glyph && <Glyph glyph={question.glyph} solved />}
        {question.lines.length > 0 && <ReadText lines={question.lines} fills={fills} />}
        {question.prompt && <ReadText lines={[question.prompt]} fills={question.sample ? [question.sample] : []} />}
        {question.source && <p className="max-w-prose">{question.source}</p>}
        {question.chart && <ExamChart chart={question.chart} />}
        {options.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {options.map((option, i) =>
              // A shared bank is long, so only the options that matter here are repeated.
              question.options || i === question.answer || i === given ? (
                <OptionChip key={i} option={option} index={i} right={i === question.answer} chosen={i === given} />
              ) : null,
            )}
          </ul>
        )}
        {typeof question.answer === "string" && (
          <p>
            Đáp án:{" "}
            <span lang="zh-CN" className="text-xl font-medium">
              {question.answer}
            </span>
            {result === false && isAnswered(question, run.answers) && (
              <>
                {" "}
                · Bạn viết: <span lang="zh-CN">{given}</span>
              </>
            )}
          </p>
        )}
        {question.answer === null && <WritingReview exam={exam} run={run} question={question} />}
        {question.explanation && <p className="max-w-prose">{question.explanation}</p>}
      </div>
    </div>
  );
}

export function ExamResult({ exam, run }: { exam: MockExam; run: ExamRun }) {
  const sections = runSections(exam, run);
  const questions = sections.flatMap(sectionQuestions);
  const score = scoreRun(exam, run);
  const percent = toPercent(score);
  const pending = questions.length - score.total;
  // Decided once, so a card does not vanish while the learner is marking it.
  const [toReview] = useState(
    () =>
      new Set(
        questions
          .filter((q) => (q.answer === null && !q.maxChars) || !isCorrect(q, run.answers, run.marks))
          .map((q) => q.id),
      ),
  );
  const [onlyMissed, setOnlyMissed] = useState(toReview.size > 0);

  return (
    <>
      <section className="rounded-xl border bg-card p-6">
        <h2 className="text-xl font-semibold">Kết quả</h2>
        <p className="mt-2 text-5xl font-bold text-primary tabular-nums">{percent}%</p>
        <p className="mt-2">
          Đúng {score.correct}/{score.total} câu.{" "}
          {percent >= PASS_PERCENT ? "Bạn vượt mốc tham khảo." : `Mốc tham khảo để đạt là ${PASS_PERCENT}%.`}
        </p>
        {pending > 0 && (
          <p className="mt-1 font-medium">Còn {pending} câu cần bạn tự chấm ở dưới, điểm sẽ cập nhật theo.</p>
        )}
        <dl className="mt-5 grid max-w-md gap-3">
          {sections.map((section) => {
            const part = scoreQuestions(sectionQuestions(section), run.answers, run.marks);
            return (
              <div key={section.id}>
                <dt className="flex justify-between">
                  <span>{SECTION_TITLES[section.id]}</span>
                  <span className="tabular-nums">
                    {part.total === 0 ? "chưa chấm" : `${part.correct}/${part.total}`}
                  </span>
                </dt>
                <dd className="mt-1">
                  <Progress value={toPercent(part)} aria-label={SECTION_TITLES[section.id]} />
                </dd>
              </div>
            );
          })}
        </dl>
        {sections.length < exam.sections.length && (
          <p className="mt-4 text-sm text-muted-foreground">Điểm này chưa gồm phần nghe.</p>
        )}
        <Button size="lg" variant="outline" className="mt-6" onClick={() => closeExam(exam)}>
          <RotateCcw /> Thi lại
        </Button>
      </section>
      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Đáp án và giải thích</h2>
          {toReview.size > 0 && toReview.size < questions.length && (
            <Button variant="outline" onClick={() => setOnlyMissed(!onlyMissed)}>
              {onlyMissed ? `Xem cả ${questions.length} câu` : `Chỉ xem ${toReview.size} câu cần xem lại`}
            </Button>
          )}
        </div>
        {sections.map((section) => {
          const cards = section.parts
            .flatMap((part) => part.groups)
            .map((group) => ({ group, shown: group.questions.filter((q) => !onlyMissed || toReview.has(q.id)) }))
            .filter(({ shown }) => shown.length > 0);
          return cards.length === 0 ? null : (
            <section key={section.id} className="mb-8">
              <h3 className="mb-3 text-lg font-semibold">{SECTION_TITLES[section.id]}</h3>
              <div className="grid grid-cols-1 gap-3">
                {cards.map(({ group, shown }) => (
                  <article
                    key={shown[0]?.id}
                    className={cn(
                      "grid grid-cols-1 gap-6 rounded-xl border bg-card p-4 sm:p-6",
                      group.lines && "lg:grid-cols-2 lg:items-start",
                    )}
                  >
                    {group.lines && (
                      <ReadText
                        lines={group.lines}
                        fills={group.questions.flatMap((q) => {
                          const option =
                            typeof q.answer === "number" ? (q.options ?? group.bank)?.[q.answer] : undefined;
                          if (option && !isScene(option)) return [option];
                          return q.maxChars && q.sample ? [q.sample] : [];
                        })}
                      />
                    )}
                    <div className="grid min-w-0 grid-cols-1 gap-6">
                      {shown.map((question) => (
                        <QuestionReview key={question.id} exam={exam} run={run} group={group} question={question} />
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </section>
    </>
  );
}
