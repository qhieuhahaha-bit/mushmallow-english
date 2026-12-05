"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { CircleCheck, Circle, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { setLessonCompleted } from "@/lib/learning/actions";

type Status = "guest" | "not_started" | "in_progress" | "completed";

export function LessonProgressButton({ slug, initial }: { slug: string; initial: Status }) {
  const pathname = usePathname();
  const [status, setStatus] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (status === "guest") {
    return (
      <p className="text-sm text-muted-foreground">
        <Link
          href={`/login?next=${encodeURIComponent(pathname)}`}
          className="font-medium text-sky-ink underline underline-offset-4"
        >
          Đăng nhập
        </Link>{" "}
        để đánh dấu bài đã học và lưu tiến độ.
      </p>
    );
  }

  const done = status === "completed";
  const toggle = () =>
    startTransition(async () => {
      setError(null);
      const res = await setLessonCompleted(slug, !done);
      if (res.ok) setStatus(res.status);
      else setError(res.message);
    });

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant={done ? "sage" : "outline"} onClick={toggle} disabled={pending} aria-pressed={done}>
        {pending ? (
          <Loader2 className="animate-spin" aria-hidden />
        ) : done ? (
          <CircleCheck aria-hidden />
        ) : (
          <Circle aria-hidden />
        )}
        {done ? "Đã học xong" : "Đánh dấu đã học xong"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-blush-ink">
          {error}
        </p>
      )}
    </div>
  );
}
