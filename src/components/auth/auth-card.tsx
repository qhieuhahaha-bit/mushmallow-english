import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function AuthCard({
  title,
  description,
  children,
  footer,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("w-full max-w-md space-y-4", className)}>
      <Card className="gap-6 p-6 sm:p-8">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold">{title}</h1>
          {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {children}
      </Card>
      {footer ? <div className="text-center text-sm text-muted-foreground">{footer}</div> : null}
    </div>
  );
}

export function AuthUnavailable() {
  return (
    <p role="status" className="rounded-lg bg-butter-soft px-3 py-2 text-sm text-butter-ink">
      Tính năng tài khoản chưa được bật trên máy chủ này. Bạn vẫn có thể xem bài học mà không cần đăng nhập.
    </p>
  );
}
