import { CloudOff } from "lucide-react";

import { cn } from "@/lib/utils";

export function ErrorState({
  title = "Đã có lỗi xảy ra",
  description = "Không tải được nội dung. Anh/chị thử lại sau ít phút nhé.",
  action,
  className,
}: {
  title?: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-3 rounded-xl border border-blush bg-blush-soft px-6 py-10 text-center",
        className,
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-card text-blush-ink">
        <CloudOff className="size-6" aria-hidden />
      </span>
      <div className="max-w-md space-y-1">
        <p className="font-semibold text-blush-ink">{title}</p>
        <div className="text-sm leading-relaxed text-foreground">{description}</div>
      </div>
      {action}
    </div>
  );
}
