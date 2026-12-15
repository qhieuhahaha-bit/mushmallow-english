"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Flame, RotateCcw, Sparkles, Timer, Trophy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { buildRounds, makeRng } from "@/lib/games/builders";
import { gameBySlug, roundCount, type GamePool, type GameSlug, type Round } from "@/lib/games/types";
import { finishGame, type GameResult } from "@/lib/learning/game-actions";

import { CardRound, ChoiceRound, MatchRound, OrderRound, TypeRound, type Outcome } from "./rounds";

const RACE_SECONDS = 60;

function RoundView({
  round,
  onDone,
  auto,
  last,
}: {
  round: Round;
  onDone: (o: Outcome) => void;
  auto: boolean;
  last: boolean;
}) {
  switch (round.kind) {
    case "card":
      return <CardRound round={round} onDone={onDone} />;
    case "match":
      return <MatchRound round={round} onDone={onDone} last={last} />;
    case "choice":
      return <ChoiceRound round={round} onDone={onDone} auto={auto} last={last} />;
    case "type":
      return <TypeRound round={round} onDone={onDone} last={last} />;
    case "order":
      return <OrderRound round={round} onDone={onDone} last={last} />;
  }
}

function Clock({ seconds, onEnd }: { seconds: number; onEnd: () => void }) {
  const [left, setLeft] = useState(seconds);
  const ended = useRef(false);
  useEffect(() => {
    const t = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (left <= 0 && !ended.current) {
      ended.current = true;
      onEnd();
    }
  }, [left, onEnd]);
  return (
    <span
      role="timer"
      aria-label={`Còn ${Math.max(left, 0)} giây`}
      className="inline-flex items-center gap-1 rounded-full border bg-card px-3 py-1 text-sm font-medium tabular-nums"
    >
      <Timer className="size-4" aria-hidden /> {Math.max(left, 0)}s
    </span>
  );
}

export function GameRunner({
  game,
  source,
  pool,
  backHref,
}: {
  game: GameSlug;
  source: string;
  pool: GamePool;
  backHref: string;
}) {
  const def = gameBySlug(game)!;
  const race = game === "vocabulary-race";
  const [rounds, setRounds] = useState<Round[]>(() => []);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState<Outcome>({ correct: 0, total: 0 });
  const [phase, setPhase] = useState<"intro" | "play" | "result">("intro");
  const [result, setResult] = useState<GameResult | null>(null);
  const [pending, startTransition] = useTransition();
  const startedAt = useRef(0);
  const finished = useRef(false);

  const start = () => {
    setRounds(buildRounds(game, pool, makeRng(Math.floor(Math.random() * 2 ** 31))));
    setIndex(0);
    setScore({ correct: 0, total: 0 });
    setResult(null);
    finished.current = false;
    startedAt.current = Date.now();
    setPhase("play");
  };

  const finish = (final: Outcome) => {
    if (finished.current) return;
    finished.current = true;
    setScore(final);
    setPhase("result");
    const durationS = Math.round((Date.now() - startedAt.current) / 1000);
    startTransition(async () => {
      try {
        setResult(await finishGame({ game, source, correct: final.correct, total: final.total, durationS }));
      } catch {
        setResult({ ok: false, message: "Không tính được XP vì mất kết nối. Kết quả vẫn hiển thị bên dưới." });
      }
    });
  };

  const onDone = (o: Outcome) => {
    const next = { correct: score.correct + o.correct, total: score.total + o.total };
    if (index + 1 >= rounds.length) finish(next);
    else {
      setScore(next);
      setIndex(index + 1);
    }
  };

  if (phase === "intro") {
    return (
      <div className="space-y-4 rounded-2xl border bg-card p-6">
        <p>
          {race
            ? `Bạn có ${RACE_SECONDS} giây để trả lời càng nhiều từ càng tốt. Chọn xong tự sang câu kế tiếp.`
            : `Mỗi ván có ${game === "word-matching" ? "15 cặp từ" : game === "sentence-building" ? "tối đa 8 câu" : "tối đa 10 câu"}. Mỗi câu đúng được 2 XP, làm đúng hết được thêm 5 XP.`}
        </p>
        <Button type="button" size="lg" onClick={start}>
          Bắt đầu chơi
        </Button>
      </div>
    );
  }

  if (phase === "result") {
    const pct = score.total ? Math.round((100 * score.correct) / score.total) : 0;
    const xp = result?.ok ? result : null;
    return (
      <div className="space-y-5 rounded-2xl border bg-card p-6" aria-live="polite">
        <div className="flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-full bg-butter-soft text-butter-ink">
            <Trophy aria-hidden />
          </span>
          <div>
            <p className="font-serif text-3xl font-semibold">
              {score.correct}/{score.total} <span className="text-lg font-normal text-muted-foreground">({pct}%)</span>
            </p>
            <p className="text-sm text-muted-foreground">{def.title}</p>
          </div>
        </div>
        {pending && !result && <p className="text-sm text-muted-foreground">Đang tính XP…</p>}
        {result && !result.ok && <p className="text-sm text-blush-ink">{result.message}</p>}
        {xp && (
          <div className="space-y-3 rounded-xl bg-butter-soft p-4 text-butter-ink">
            <p className="flex items-center gap-2 font-semibold">
              <Sparkles className="size-4" aria-hidden /> +{xp.xp} XP
              {xp.leveledUp && <span> · Lên cấp {xp.level}!</span>}
            </p>
            {xp.saved ? (
              <>
                <div className="space-y-1">
                  <Progress
                    value={xp.levelSize ? ((xp.levelProgress ?? 0) / xp.levelSize) * 100 : 0}
                    aria-label="Tiến độ lên cấp tiếp theo"
                  />
                  <p className="text-sm">
                    Cấp {xp.level} · {xp.levelProgress}/{xp.levelSize} XP đến cấp sau · tổng {xp.xpTotal} XP
                  </p>
                </div>
                <p className="flex items-center gap-1 text-sm">
                  <Flame className="size-4" aria-hidden /> Chuỗi {xp.streak} ngày học liên tiếp
                </p>
                {xp.dayCapReached && (
                  <p className="text-sm">Hôm nay bạn đã đạt mức XP tối đa từ trò chơi. Mai chơi tiếp nhé!</p>
                )}
              </>
            ) : (
              <p className="text-sm">
                Bạn đang chơi với tư cách khách nên XP chưa được lưu.{" "}
                <Link
                  href={`/login?next=${encodeURIComponent(backHref)}`}
                  className="font-medium underline underline-offset-4"
                >
                  Đăng nhập
                </Link>{" "}
                để giữ XP, cấp độ và chuỗi ngày học.
              </p>
            )}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={start}>
            <RotateCcw aria-hidden /> Chơi lại
          </Button>
          <Button asChild variant="outline">
            <Link href={backHref}>Đổi trò chơi</Link>
          </Button>
        </div>
      </div>
    );
  }

  const round = rounds[index];
  const answered = rounds.slice(0, index).reduce((n, r) => n + roundCount(r), 0);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium tabular-nums">
          {race
            ? `Đã trả lời ${score.total} · đúng ${score.correct}`
            : `Vòng ${index + 1}/${rounds.length} · đúng ${score.correct}/${answered}`}
        </p>
        {race && <Clock seconds={RACE_SECONDS} onEnd={() => finish(score)} />}
      </div>
      {!race && <Progress value={(index / rounds.length) * 100} aria-label="Tiến độ ván chơi" />}
      <RoundView key={round.id} round={round} onDone={onDone} auto={race} last={index + 1 >= rounds.length} />
    </div>
  );
}
