import Link from "next/link";
import { ArrowRight, ClipboardCheck, Timer } from "lucide-react";

import { ReviewStatusBadge } from "@/components/content/review-status-badge";
import type { LoadedTest } from "@/lib/content/tests";
import { TEST_TYPE_LABEL, testHref } from "@/lib/content/tests";
import type { TestType } from "@/lib/content/schema";

export function TestCard({ test }: { test: LoadedTest }) {
  return (
    <Link
      href={testHref(test)}
      className="group flex items-start gap-3 rounded-xl border bg-card p-4 transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-blush-soft text-blush-ink">
        <ClipboardCheck className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm font-medium text-muted-foreground">{TEST_TYPE_LABEL[test.testType]}</p>
        <p className="text-lg font-semibold">{test.title}</p>
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
          <span>{test.questionCount} câu</span>·
          <span className="inline-flex items-center gap-1">
            <Timer className="size-3.5" aria-hidden /> {test.timeLimitMin} phút
          </span>
          {test.units?.length ? (
            <>
              · Unit {test.units[0]}–{test.units.at(-1)}
            </>
          ) : null}
        </p>
        <div className="pt-1">
          <ReviewStatusBadge status={test.meta.reviewStatus} />
        </div>
      </div>
      <ArrowRight
        className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}

/** Every test type in order; types without a test yet say so. */
export function TestTypeGrid({ types, tests }: { types: readonly TestType[]; tests: LoadedTest[] }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {types.flatMap((type) => {
        const list = tests.filter((t) => t.testType === type);
        if (!list.length) {
          return [
            <li key={type} className="rounded-xl border border-dashed bg-card/60 p-4 text-sm text-muted-foreground">
              <span className="block font-medium text-foreground">{TEST_TYPE_LABEL[type]}</span>
              Đề đang được biên soạn.
            </li>,
          ];
        }
        return list.map((t) => (
          <li key={t.slug}>
            <TestCard test={t} />
          </li>
        ));
      })}
    </ul>
  );
}
