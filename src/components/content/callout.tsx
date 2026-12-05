import { Info, Lightbulb, Pin, TriangleAlert, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

const TONES: Record<"info" | "tip" | "warning" | "remember", { icon: LucideIcon; label: string; className: string }> = {
  info: { icon: Info, label: "Thông tin", className: "bg-sky-soft border-sky text-sky-ink" },
  tip: { icon: Lightbulb, label: "Mẹo", className: "bg-sage-soft border-sage text-sage-ink" },
  warning: { icon: TriangleAlert, label: "Chú ý", className: "bg-blush-soft border-blush text-blush-ink" },
  remember: { icon: Pin, label: "Ghi nhớ", className: "bg-butter-soft border-butter text-butter-ink" },
};

export function Callout({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof TONES;
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const t = TONES[tone];
  const Icon = t.icon;
  return (
    <aside role="note" className={cn("flex gap-3 rounded-xl border-l-4 px-4 py-3", t.className, className)}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="space-y-1">
        <p className="font-semibold">{title ?? t.label}</p>
        <div className="leading-relaxed text-foreground">{children}</div>
      </div>
    </aside>
  );
}
