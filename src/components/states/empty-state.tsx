import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";

import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center",
        className,
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-butter-soft text-butter-ink">
        <Icon className="size-6" aria-hidden />
      </span>
      <div className="max-w-md space-y-1">
        <p className="font-semibold">{title}</p>
        {description && <div className="text-sm leading-relaxed text-muted-foreground">{description}</div>}
      </div>
      {action}
    </div>
  );
}
