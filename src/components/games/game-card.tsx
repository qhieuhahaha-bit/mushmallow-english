import Link from "next/link";
import { ArrowRight, Gamepad2 } from "lucide-react";

import { cn } from "@/lib/utils";
import type { GAMES } from "@/lib/games/types";

const TONE = {
  butter: "bg-butter-soft text-butter-ink",
  blush: "bg-blush-soft text-blush-ink",
  sky: "bg-sky-soft text-sky-ink",
  sage: "bg-sage-soft text-sage-ink",
  lavender: "bg-lavender-soft text-lavender-ink",
} as const;

export function GameCard({ game, href, note }: { game: (typeof GAMES)[number]; href: string; note?: string }) {
  return (
    <Link
      href={href}
      className="group flex items-start gap-3 rounded-xl border bg-card p-4 transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", TONE[game.tone])}>
        <Gamepad2 className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{game.title}</p>
        <p className="text-sm text-muted-foreground">{game.desc}</p>
        {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
      </div>
      <ArrowRight
        className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}
