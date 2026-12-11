import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import { TestPage } from "@/components/exam/test-page";
import { Button } from "@/components/ui/button";
import { programOfLevel } from "@/lib/content/schema";
import { allTests, findTest } from "@/lib/content/tests";
import { findIeltsLevel } from "@/lib/navigation";

type Props = PageProps<"/tests/[slug]">;

export function generateStaticParams() {
  return allTests().map((t) => ({ slug: t.slug }));
}

async function load(props: Props) {
  return findTest((await props.params).slug);
}

function where(level: string) {
  if (programOfLevel(level as never) === "ielts") {
    const l = findIeltsLevel(level);
    return { label: `IELTS ${l?.title ?? level}`, back: "/tests/ielts", backLabel: "Đề IELTS" };
  }
  const g = level.slice(1);
  return { label: `Lớp ${g}`, back: `/tests/foundation/${g}`, backLabel: `Đề kiểm tra lớp ${g}` };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const t = await load(props);
  return { title: t ? `${t.title} · ${where(t.level).label}` : "Không tìm thấy đề" };
}

export default async function Page(props: Props) {
  const test = await load(props);
  if (!test) notFound();
  const w = where(test.level);
  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href={w.back}>
          <ChevronLeft aria-hidden /> {w.backLabel}
        </Link>
      </Button>
      <TestPage test={test} levelLabel={w.label} />
    </div>
  );
}
