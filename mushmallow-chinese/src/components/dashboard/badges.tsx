import { BADGES } from "@/lib/goals";
import { cn } from "@/lib/utils";
import type { ProgressState } from "@/types/progress";

/** Badges look like name seals: an outline until earned, then stamped in red. */
export function Badges({ progress }: { progress: ProgressState | null }) {
  const badges = BADGES.map((badge) => {
    const value = progress ? badge.value(progress) : 0;
    return { ...badge, value, earned: value >= badge.target };
  });
  return (
    <section aria-labelledby="badges">
      <h2 id="badges" className="mb-4 text-xl font-semibold">
        Huy hiệu{" "}
        {progress && (
          <span className="font-normal text-muted-foreground">
            ({badges.filter((badge) => badge.earned).length}/{badges.length})
          </span>
        )}
      </h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
        {badges.map(({ mark, title, description, target, value, earned }) => (
          <li key={title} className="flex items-start gap-3">
            <span
              lang="zh-CN"
              aria-hidden
              className={cn(
                "flex size-12 shrink-0 items-center justify-center rounded-md border-2 text-2xl font-bold",
                earned ? "border-seal bg-seal text-card" : "border-dashed text-muted-foreground",
              )}
            >
              {mark}
            </span>
            <p className="min-w-0 leading-snug">
              <span className="block font-semibold">{title}</span>
              <span className="block text-sm text-muted-foreground">{description}</span>
              <span className={cn("block text-sm tabular-nums", earned ? "font-medium" : "text-muted-foreground")}>
                {earned ? "Đã đạt" : progress ? `${value}/${target}` : "–"}
              </span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
