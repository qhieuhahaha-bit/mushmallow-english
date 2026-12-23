import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { MockCard, TestCard } from "@/components/exam/test-list";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { allMocks } from "@/lib/content/mocks";
import { ieltsTestList } from "@/lib/content/tests";
import { IELTS_LEVELS } from "@/lib/navigation";

export const metadata: Metadata = { title: "Đề IELTS" };

export default function Page() {
  const tests = ieltsTestList();
  const mocks = allMocks();
  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/tests">
          <ChevronLeft aria-hidden /> Test Center
        </Link>
      </Button>
      <PageHeader
        eyebrow="IELTS"
        title="Đề IELTS"
        description="Full mock đủ 4 kỹ năng, đề Listening (4 part), Reading (3 passage) và mini mock 40 phút. Có band ước lượng theo từng kỹ năng."
      />
      {IELTS_LEVELS.map((level) => {
        const list = tests.filter((t) => t.level === level.slug);
        const full = mocks.filter((m) => m.level === level.slug);
        return (
          <section key={level.slug} aria-labelledby={`level-${level.slug}`} className="space-y-3">
            <h2 id={`level-${level.slug}`} className="flex items-center gap-2 text-xl font-semibold">
              {level.title} <Badge variant={level.tone}>Band {level.bandRange}</Badge>
            </h2>
            {full.length > 0 && (
              <ul className="grid gap-3 sm:grid-cols-3">
                {full.map((m) => (
                  <li key={m.slug}>
                    <MockCard mock={m} />
                  </li>
                ))}
              </ul>
            )}
            {list.length ? (
              <ul className="grid gap-3 md:grid-cols-2">
                {list.map((t) => (
                  <li key={t.slug}>
                    <TestCard test={t} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed bg-card/60 p-4 text-sm text-muted-foreground">
                Đề của cấp này đang được biên soạn.
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}
