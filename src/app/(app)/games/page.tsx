import type { Metadata } from "next";
import { Suspense } from "react";
import { Flame, Sparkles, Star } from "lucide-react";

import { GameCard } from "@/components/games/game-card";
import { PageHeader } from "@/components/page-header";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { GAMES, gameBySlug } from "@/lib/games/types";
import { getGameStats } from "@/lib/learning/game-stats";

export const metadata: Metadata = { title: "Trò chơi ôn tập" };

const fmt = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

async function Profile() {
  const s = await getGameStats();
  if (!s) {
    return (
      <p className="rounded-xl border border-dashed bg-card/60 p-4 text-sm text-muted-foreground">
        Chơi thử không cần tài khoản. Đăng nhập để lưu XP, cấp độ và chuỗi ngày học.
      </p>
    );
  }
  return (
    <section aria-labelledby="my-games" className="space-y-4 rounded-2xl border bg-card p-5">
      <h2 id="my-games" className="sr-only">
        Thành tích trò chơi của bạn
      </h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1">
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <Star className="size-4" aria-hidden /> Cấp {s.level}
          </p>
          <Progress value={(s.levelProgress / s.levelSize) * 100} aria-label="Tiến độ lên cấp tiếp theo" />
          <p className="text-sm tabular-nums">
            {s.levelProgress}/{s.levelSize} XP đến cấp sau
          </p>
        </div>
        <div>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <Sparkles className="size-4" aria-hidden /> Tổng XP
          </p>
          <p className="text-2xl font-semibold tabular-nums">{s.xp}</p>
        </div>
        <div>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <Flame className="size-4" aria-hidden /> Chuỗi ngày học
          </p>
          <p className="text-2xl font-semibold tabular-nums">
            {s.streak} <span className="text-sm font-normal text-muted-foreground">(dài nhất {s.bestStreak})</span>
          </p>
        </div>
      </div>
      {s.recent.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold">Các ván gần đây · đã chơi {s.played} ván</h3>
          <ul className="divide-y text-sm">
            {s.recent.map((r, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-2 py-1.5">
                <span>
                  {gameBySlug(r.game)?.title ?? r.game} · {r.source ?? ""}
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {r.accuracy != null ? `${Math.round(r.accuracy)}%` : ""} · +{r.xp} XP · {fmt.format(new Date(r.at))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default function Page() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Luyện tập"
        title="Trò chơi ôn tập"
        description="10 trò chơi dùng từ và câu hỏi thật của từng lớp hoặc từng cấp IELTS. Chọn trò chơi, rồi chọn lớp hoặc unit muốn ôn."
      />
      <Suspense fallback={<Skeleton className="h-32 w-full" />}>
        <Profile />
      </Suspense>
      <ul className="grid gap-3 md:grid-cols-2">
        {GAMES.map((g) => (
          <li key={g.slug}>
            <GameCard game={g} href={`/games/${g.slug}`} />
          </li>
        ))}
      </ul>
    </div>
  );
}
