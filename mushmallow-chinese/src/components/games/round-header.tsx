import { Progress } from "@/components/ui/progress";

export function RoundHeader({ at, total, right }: { at: number; total: number; right: number }) {
  return (
    <div className="mb-6 flex items-center gap-4">
      <Progress value={(at / total) * 100} aria-label="Tiến độ ván chơi" />
      <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
        Câu {Math.min(at + 1, total)}/{total}, đúng {right}
      </span>
    </div>
  );
}
