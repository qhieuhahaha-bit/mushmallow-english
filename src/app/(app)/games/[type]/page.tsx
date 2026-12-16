import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft } from "lucide-react";

import { GameRunner } from "@/components/games/game-runner";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { LevelCode } from "@/lib/content/schema";
import { canPlay, MIN_ITEMS } from "@/lib/games/builders";
import { gameSources, getGamePool } from "@/lib/games/pool";
import { GAMES, gameBySlug, type GamePool } from "@/lib/games/types";

type Props = PageProps<"/games/[type]">;

export function generateStaticParams() {
  return GAMES.map((g) => ({ type: g.slug }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const g = gameBySlug((await props.params).type);
  return { title: g ? `${g.title} · Trò chơi` : "Không tìm thấy" };
}

/** At most `n` words spread evenly over the pool, so one page does not carry the whole level. */
function thin(pool: GamePool, n = 220): GamePool {
  if (pool.words.length <= n) return pool;
  const step = pool.words.length / n;
  return { ...pool, words: Array.from({ length: n }, (_, i) => pool.words[Math.floor(i * step)]) };
}

async function Play({
  game,
  searchParams,
}: {
  game: NonNullable<ReturnType<typeof gameBySlug>>;
  searchParams: Props["searchParams"];
}) {
  const sources = gameSources().filter((s) => s.words > 0);
  const raw = (await searchParams).source;
  const [levelId, scope] = (typeof raw === "string" ? raw : `${sources[0]?.id}`).split(":");
  const source = sources.find((s) => s.id === levelId) ?? sources[0];
  const scopeOk = scope && source.scopes.some((s) => s.id === scope) ? scope : undefined;
  const pool = thin(getGamePool(source.id as LevelCode, scopeOk));
  const key = `${source.id}${scopeOk ? `:${scopeOk}` : ""}`;

  return (
    <div className="space-y-6">
      <form
        method="get"
        action={`/games/${game.slug}`}
        className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4"
      >
        <label className="space-y-1 text-sm font-medium">
          Nguồn từ và câu hỏi
          <select
            name="source"
            defaultValue={key}
            className="block h-10 min-w-56 rounded-lg border bg-card px-3 text-base font-normal outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {sources.map((s) => (
              <optgroup key={s.id} label={s.label}>
                <option value={s.id}>
                  {s.label} · tất cả ({s.words} từ)
                </option>
                {s.scopes.map((sc) => (
                  <option key={sc.id} value={`${s.id}:${sc.id}`}>
                    {sc.label} ({sc.words} từ)
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <Button type="submit" variant="outline">
          Đổi nguồn
        </Button>
        <p className="text-sm text-muted-foreground">
          Lớp 7–12 và các cấp IELTS còn lại sẽ có khi nội dung được soạn xong.
        </p>
      </form>
      {canPlay(game.slug, pool) ? (
        <GameRunner key={key} game={game.slug} source={key} pool={pool} backHref="/games" />
      ) : (
        <EmptyState
          title="Nguồn này chưa đủ dữ liệu cho trò chơi này"
          description={`Trò chơi cần ít nhất ${MIN_ITEMS[game.slug]} ${game.needs === "questions" ? "câu hỏi ngữ pháp" : "từ phù hợp"}. Hãy chọn nguồn lớn hơn, ví dụ “tất cả”.`}
        />
      )}
    </div>
  );
}

export default async function Page(props: Props) {
  const game = gameBySlug((await props.params).type);
  if (!game) notFound();
  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/games">
          <ChevronLeft aria-hidden /> Trò chơi ôn tập
        </Link>
      </Button>
      <PageHeader eyebrow="Trò chơi" title={game.title} description={game.desc} />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Play game={game} searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
