"use client";

import Link from "next/link";

import { GridMark } from "@/components/chinese/grid-mark";
import { gameHref, GAMES } from "@/data/games";
import { useProgress } from "@/lib/progress";

export function GameList() {
  const progress = useProgress();
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {GAMES.map((game) => {
        const best = progress?.bestGames[game.id];
        return (
          <li key={game.id}>
            <Link
              href={gameHref(game.id)}
              className="flex h-full items-center gap-4 rounded-xl border bg-card p-5 transition-colors outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60"
            >
              <GridMark char={game.mark} className="size-20" />
              <span className="min-w-0">
                <span className="block text-lg font-semibold">{game.title}</span>
                <span className="block text-muted-foreground">{game.summary}</span>
                <span className="mt-1 block min-h-5 text-sm font-medium text-primary">
                  {best !== undefined && `Kỷ lục: ${best} ${game.unit}`}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
