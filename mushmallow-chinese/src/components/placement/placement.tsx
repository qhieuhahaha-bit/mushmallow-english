"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";

import { Loading } from "@/components/layout/loading";
import { ChoiceExercise } from "@/components/lesson/choice-exercise";
import { OrderExercise } from "@/components/lesson/order-exercise";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { levelName } from "@/data/hsk-levels";
import { buildRound, place, ROUND_PASS, ROUND_SIZE, type RoundResult } from "@/lib/placement";
import type { Question } from "@/lib/practice";
import { recordActivity } from "@/lib/progress";
import { useModule } from "@/lib/use-module";
import type { HskLevel } from "@/types/content";

const load = () => import("@/data").then((module) => module.getUnits);

interface Round {
  level: HskLevel;
  questions: Question[];
  answers: boolean[];
  index: number;
}

function Result({
  start,
  results,
  onRestart,
}: {
  start: HskLevel | null;
  results: RoundResult[];
  onRestart: () => void;
}) {
  const beginner = start === 1;
  return (
    <section className="rounded-xl border bg-card p-6">
      <h2 className="text-xl font-semibold">Bạn nên bắt đầu từ</h2>
      <p role="status" className="my-3 text-5xl font-bold text-primary">
        {start === null ? "Phần thi thử" : beginner ? "Nhập môn" : levelName(start)}
      </p>
      <p className="max-w-prose">
        {start === null
          ? "Bạn nhận ra từ ở cả cấp cao nhất. Làm đề thi thử HSK 7–9 để biết phần nghe, viết và dịch ra sao."
          : beginner
            ? "Học Pinyin và cách viết trước, rồi sang HSK 1. Đã biết đọc Pinyin thì vào thẳng HSK 1 cũng được."
            : `Bạn đã nắm phần lớn từ trước cấp này. Bài nào thấy dễ thì làm phần Luyện tập rồi đi tiếp.`}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link href={start === null ? "/thi-thu/7" : beginner ? "/nhap-mon" : `/hsk/${start}/1`}>
            {start === null ? "Vào đề HSK 7–9" : beginner ? "Học Nhập môn" : `Học ${levelName(start)}`} <ArrowRight />
          </Link>
        </Button>
        {beginner && (
          <Button asChild size="lg" variant="outline">
            <Link href="/hsk/1/1">Vào thẳng HSK 1</Link>
          </Button>
        )}
        <Button size="lg" variant="outline" onClick={onRestart}>
          <RotateCcw /> Làm lại
        </Button>
      </div>
      <h3 className="mt-8 mb-2 font-semibold">Kết quả từng cấp</h3>
      <ul className="grid max-w-md gap-2">
        {[...results]
          .sort((a, b) => a.level - b.level)
          .map(({ level, right }) => (
            <li key={level} className="flex justify-between gap-4">
              <span>{levelName(level)}</span>
              <span className="tabular-nums">
                đúng {right}/{ROUND_SIZE}, {right >= ROUND_PASS ? "đạt" : "chưa đạt"}
              </span>
            </li>
          ))}
      </ul>
      <p className="mt-4 max-w-prose text-sm text-muted-foreground">
        Bài này chỉ hỏi vài từ và vài câu của mỗi cấp, nên kết quả là gợi ý, không phải điểm HSK.
      </p>
    </section>
  );
}

export function Placement() {
  const getUnits = useModule(load);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [round, setRound] = useState<Round | null>(null);

  if (!getUnits) return <Loading>Đang tải câu hỏi…</Loading>;

  const begin = (known: RoundResult[]) => {
    const step = place(known);
    setResults(known);
    setRound(
      "next" in step
        ? { level: step.next, questions: buildRound(getUnits(step.next), Math.random), answers: [], index: 0 }
        : null,
    );
  };

  if (!round) {
    const step = place(results);
    if (results.length > 0 && "start" in step) {
      return <Result start={step.start} results={results} onRestart={() => begin([])} />;
    }
    return (
      <section className="rounded-xl border bg-card p-6">
        <h2 className="text-xl font-semibold">Khoảng 5 đến 10 phút</h2>
        <p className="mt-2 max-w-prose">
          Mỗi lượt có {ROUND_SIZE} câu của một cấp: chọn nghĩa của từ và xếp câu. Làm tốt thì lượt sau khó hơn, làm chưa
          tốt thì dễ hơn. Câu nào không biết, bạn bấm “Không biết” chứ đừng đoán, kết quả sẽ sát hơn.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button size="lg" onClick={() => begin([])}>
            Bắt đầu <ArrowRight />
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/nhap-mon">Tôi chưa học chữ nào</Link>
          </Button>
        </div>
      </section>
    );
  }

  const { level, questions, answers, index } = round;
  const question = questions[index]!;
  const answered = answers.length > index;
  const isLast = index + 1 === questions.length;
  const next = (given: boolean[]) => {
    if (isLast) {
      recordActivity();
      begin([...results, { level, right: given.filter(Boolean).length }]);
    } else setRound({ ...round, answers: given, index: index + 1 });
  };
  const answer = (right: boolean) => setRound({ ...round, answers: [...answers, right] });

  return (
    <section className="rounded-xl border bg-card p-4 sm:p-6">
      <div className="mb-6 flex items-center gap-4">
        <Progress value={(answers.length / questions.length) * 100} aria-label="Tiến độ lượt này" />
        <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
          {levelName(level)}, câu {index + 1}/{questions.length}
        </span>
      </div>
      {question.type === "ordering" ? (
        <OrderExercise key={question.id} question={question} onAnswer={answer} />
      ) : (
        <ChoiceExercise key={question.id} question={question} onAnswer={answer} />
      )}
      {answered ? (
        <Button size="lg" autoFocus className="mt-6 max-sm:w-full" onClick={() => next(answers)}>
          {isLast ? "Tiếp tục" : "Câu tiếp theo"} <ArrowRight />
        </Button>
      ) : (
        <Button size="lg" variant="outline" className="mt-3 max-sm:w-full" onClick={() => next([...answers, false])}>
          Không biết
        </Button>
      )}
    </section>
  );
}
