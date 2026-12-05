import type { LucideIcon } from "lucide-react";

import { TONE_CLASSES } from "@/components/tone";
import type { Tone } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/**
 * A single metric. When `value` is null the tile says there is no data yet
 * instead of showing a made-up number.
 */
export function StatTile({
  icon: Icon,
  label,
  value,
  unit,
  hint,
  tone = "butter",
}: {
  icon: LucideIcon;
  label: string;
  value: number | string | null;
  unit?: string;
  hint?: string;
  tone?: Tone;
}) {
  const t = TONE_CLASSES[tone];
  return (
    <div className="flex items-start gap-3 rounded-xl border bg-card p-4">
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", t.soft, t.ink)}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        {value === null ? (
          <p className="mt-0.5 text-base font-medium text-muted-foreground">Chưa có dữ liệu</p>
        ) : (
          <p className="mt-0.5 text-2xl font-semibold tabular-nums">
            {value}
            {unit && <span className="ml-1 text-sm font-normal text-muted-foreground">{unit}</span>}
          </p>
        )}
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}
