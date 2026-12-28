"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";

import { SpeakButton } from "@/components/chinese/speak-button";
import { ComposeGame } from "@/components/games/compose-game";
import { MemoryGame } from "@/components/games/memory-game";
import { SpeedGame } from "@/components/games/speed-game";
import { ToneGame } from "@/components/games/tone-game";
import { useWords } from "@/components/srs/use-words";
import { Button } from "@/components/ui/button";
import type { GameInfo } from "@/data/games";
import { HSK_LEVELS, levelName } from "@/data/hsk-levels";
import { useToday } from "@/lib/day";
import { DAILY_GOALS, GAME_POINTS, goalsReached } from "@/lib/goals";
import { MIN_WORDS } from "@/lib/games";
import { recordGame, useProgress } from "@/lib/progress";
import { cn } from "@/lib/utils";
import type { HskLevel, Word } from "@/types/content";

/** A word or character to look at again after the game. */
export type Missed = Pick<Word, "hanzi" | "pinyin" | "meaning">;

export interface GameResult {
  score: number;
  /** E.g. "9 lượt". */
  detail?: string;
  missed: Missed[];
}

export interface WordGameProps {
  words: Word[];
  onFinish: (result: GameResult) => void;
}

type Source = "learned" | HskLevel;

type Phase = { name: "ready" } | { name: "playing" } | { name: "over"; result: GameResult; isRecord: boolean };

const WORD_GAMES = { "lat-the": MemoryGame, "nghe-nhanh": SpeedGame, "thanh-dieu": ToneGame };

function Result({ game, phase, onAgain }: { game: GameInfo; phase: Phase & { name: "over" }; onAgain: () => void }) {
  const progress = useProgress();
  const today = useToday();
  const { result, isRecord } = phase;
  const goals = progress && today ? goalsReached(progress, today) : 0;
  return (
    <section className="rounded-xl border bg-card p-6">
      <h2 className="text-lg font-semibold">{isRecord ? "Kỷ lục mới!" : "Xong một ván"}</h2>
      <p className="mt-1">
        <span className="text-5xl font-bold text-primary tabular-nums">{result.score}</span>{" "}
        <span className="text-lg">{game.unit}</span>
        {result.detail && <span className="text-muted-foreground">, {result.detail}</span>}
      </p>
      <p className="mt-3 text-muted-foreground">
        Cộng {GAME_POINTS} điểm tích lũy. Hôm nay bạn đã xong {goals}/{DAILY_GOALS.length} nhiệm vụ.
      </p>
      {result.missed.length > 0 && (
        <>
          <h3 className="mt-6 mb-3 font-semibold">Xem lại những chữ này</h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {result.missed.map((word) => (
              <li key={word.hanzi} className="flex items-center gap-3">
                <SpeakButton text={word.hanzi} />
                <p>
                  <span lang="zh-CN" className="text-xl font-medium">
                    {word.hanzi}
                  </span>{" "}
                  <span lang="zh-Latn-pinyin" className="text-primary">
                    {word.pinyin}
                  </span>
                  <span className="block text-sm text-muted-foreground">{word.meaning}</span>
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <Button size="lg" autoFocus onClick={onAgain}>
          <RotateCcw /> Chơi lại
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/tro-choi">Trò khác</Link>
        </Button>
      </div>
    </section>
  );
}

export function Game({ game }: { game: GameInfo }) {
  const progress = useProgress();
  const all = useWords();
  const [phase, setPhase] = useState<Phase>({ name: "ready" });
  const [chosen, setChosen] = useState<Source | null>(null);
  // Fixed when a game starts: words added on another tab must not change a game in play.
  const [words, setWords] = useState<Word[]>([]);

  if (!progress || !all) return <div className="min-h-80" aria-busy />;

  const learned = Object.keys(progress.cards).flatMap((id) => all.get(id) ?? []);
  const canUseLearned = learned.length >= MIN_WORDS;
  const source = chosen ?? (canUseLearned ? "learned" : 1);

  const start = () => {
    setWords(source === "learned" ? learned : [...all.values()].filter(({ id }) => id.startsWith(`hsk${source}-`)));
    setPhase({ name: "playing" });
  };
  const finish = (result: GameResult) => {
    const isRecord = result.score > (progress.bestGames[game.id] ?? 0);
    recordGame(game.id, result.score);
    setPhase({ name: "over", result, isRecord });
  };

  if (phase.name === "over") return <Result game={game} phase={phase} onAgain={start} />;

  if (phase.name === "playing") {
    if (game.id === "ghep-chu") return <ComposeGame onFinish={finish} />;
    const WordGame = WORD_GAMES[game.id];
    return <WordGame words={words} onFinish={finish} />;
  }

  const sources: { value: Source; label: string }[] = [
    { value: "learned", label: "Từ đã học" },
    ...HSK_LEVELS.map((level) => ({ value: level, label: levelName(level) })),
  ];
  return (
    <section className="rounded-xl border bg-card p-6">
      <h2 className="text-lg font-semibold">Cách chơi</h2>
      <p className="mt-1 max-w-prose">{game.howTo}</p>
      {game.usesWords && (
        <fieldset className="mt-6">
          <legend className="mb-2 font-semibold">Chơi với</legend>
          <div className="flex flex-wrap gap-2">
            {sources.map(({ value, label }) => (
              <label
                key={value}
                className={cn(
                  "flex h-11 cursor-pointer items-center rounded-lg border px-4 font-medium transition-colors hover:border-primary has-focus-visible:ring-[3px] has-focus-visible:ring-ring/60",
                  value === source && "border-primary bg-accent text-accent-foreground",
                  value === "learned" && !canUseLearned && "cursor-not-allowed border-dashed text-muted-foreground",
                )}
              >
                <input
                  type="radio"
                  name="source"
                  className="sr-only"
                  checked={value === source}
                  disabled={value === "learned" && !canUseLearned}
                  onChange={() => setChosen(value)}
                />
                {label}
              </label>
            ))}
          </div>
          {!canUseLearned && (
            <p className="mt-2 text-sm text-muted-foreground">
              Học ít nhất {MIN_WORDS} từ để chơi bằng từ đã học. Bạn đang có {learned.length} từ.
            </p>
          )}
        </fieldset>
      )}
      <Button size="lg" className="mt-6" onClick={start}>
        Bắt đầu <ArrowRight />
      </Button>
    </section>
  );
}
