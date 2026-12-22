import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { CollocationSearch } from "@/components/collocations/collocation-search";
import { PageHeader } from "@/components/page-header";
import { PATTERNS } from "@/lib/content/collocation-patterns";
import { collocationIndex, patternCounts } from "@/lib/content/collocations";

export const metadata: Metadata = { title: "Thư viện collocation" };

export default function Page() {
  const counts = patternCounts();
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Học tập"
        title="Thư viện collocation"
        description="Những từ hay đi cùng nhau, xếp theo mẫu ghép. Lưu cụm nào vào sổ tay thì cụm đó vào lịch ôn."
      />
      <CollocationSearch items={collocationIndex()} />
      <ul className="grid gap-3 md:grid-cols-2">
        {PATTERNS.map((p) => (
          <li key={p.slug}>
            <Link
              href={`/collocations/${p.slug}`}
              className="group flex h-full items-start justify-between gap-4 rounded-xl border bg-card p-5 transition-shadow outline-none hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="space-y-1">
                <span lang="en" className="block text-lg font-semibold">
                  {p.titleEn}
                </span>
                <span className="block text-muted-foreground">
                  {p.titleVi} · {counts.get(p.pattern) ?? 0} cụm
                </span>
                <span className="block text-sm">{p.note}</span>
              </span>
              <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
