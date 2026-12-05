import { Hammer } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { PHASES } from "@/lib/navigation";

/**
 * Honest notice for a page whose real functionality arrives in a later phase.
 * Never shows fake data: it says what will be here and when.
 */
export function ComingSoon({ phase, features }: { phase: number; features: string[] }) {
  return (
    <section className="rounded-xl border bg-card p-6" aria-labelledby="coming-soon-title">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex size-10 items-center justify-center rounded-full bg-butter-soft text-butter-ink">
          <Hammer className="size-5" aria-hidden />
        </span>
        <h2 id="coming-soon-title" className="text-xl font-semibold">
          Đang xây dựng
        </h2>
        <Badge variant="butter">
          Phase {phase}: {PHASES[phase]}
        </Badge>
      </div>
      <p className="mt-3 leading-relaxed text-muted-foreground">
        Trang này mới có khung giao diện. Chức năng và nội dung thật sẽ được làm ở Phase {phase}, gồm:
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-6 marker:text-blush-ink">
        {features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
    </section>
  );
}
