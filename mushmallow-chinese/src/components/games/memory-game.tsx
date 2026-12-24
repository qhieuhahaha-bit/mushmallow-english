"use client";

import { useState } from "react";

import { useSpeak } from "@/components/chinese/use-speak";
import type { WordGameProps } from "@/components/games/game";
import { memoryScore, memoryTiles, PAIR_COUNT } from "@/lib/games";
import { cn } from "@/lib/utils";

/** How long the finished board stays, so the last pair can be read. */
const END_PAUSE_MS = 1200;

export function MemoryGame({ words, onFinish }: WordGameProps) {
  const { play } = useSpeak();
  const [tiles] = useState(() => memoryTiles(words));
  const [open, setOpen] = useState<string[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [turns, setTurns] = useState(0);
  const [message, setMessage] = useState("");

  function flip(index: number) {
    const tile = tiles[index]!;
    // Two cards that do not match stay readable until the next card is turned.
    const first = open.length === 1 ? tiles.find(({ id }) => id === open[0]) : undefined;
    if (!first) return setOpen([tile.id]);

    setOpen([first.id, tile.id]);
    setTurns(turns + 1);
    if (first.word.id !== tile.word.id) return setMessage("Chưa khớp.");

    const { hanzi, pinyin, meaning } = tile.word;
    setFound([...found, tile.word.id]);
    setOpen([]);
    setMessage(`${hanzi} ${pinyin}: ${meaning}`);
    play(hanzi);
    if (found.length + 1 === PAIR_COUNT) {
      const total = turns + 1;
      setTimeout(() => onFinish({ score: memoryScore(total), detail: `${total} lượt lật`, missed: [] }), END_PAUSE_MS);
    }
  }

  return (
    <section aria-label="Bàn chơi">
      <p className="mb-4 flex min-h-7 flex-wrap justify-between gap-x-4 text-muted-foreground">
        <span role="status" className="text-foreground">
          {message || "Chọn một thẻ để lật."}
        </span>
        <span className="tabular-nums">
          {found.length}/{PAIR_COUNT} cặp, {turns} lượt
        </span>
      </p>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3">
        {tiles.map((tile, i) => {
          const isFound = found.includes(tile.word.id);
          const isUp = isFound || open.includes(tile.id);
          const isHanzi = tile.side === "hanzi";
          return (
            <li key={tile.id}>
              <button
                type="button"
                aria-label={isUp ? undefined : `Thẻ ${i + 1}, đang úp`}
                aria-disabled={isUp || undefined}
                onClick={() => {
                  if (!isUp) flip(i);
                }}
                className={cn(
                  "flex h-24 w-full items-center justify-center rounded-xl border-2 p-2 text-center transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 sm:h-32",
                  isUp ? "bg-card" : "border-primary bg-primary hover:bg-primary/90",
                  isFound && "border-primary bg-accent text-accent-foreground",
                )}
              >
                {isUp && (
                  <span
                    lang={isHanzi ? "zh-CN" : undefined}
                    className={isHanzi ? "text-3xl font-medium sm:text-4xl" : "text-sm font-semibold sm:text-base"}
                  >
                    {isHanzi ? tile.word.hanzi : tile.word.meaning}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
