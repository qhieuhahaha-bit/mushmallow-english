import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft } from "lucide-react";

import { CollocationList } from "@/components/collocations/collocation-list";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PATTERNS } from "@/lib/content/collocation-patterns";
import { collocationsOf } from "@/lib/content/collocations";
import { IELTS_LEVELS } from "@/lib/navigation";

type Props = PageProps<"/collocations/[pattern]">;

export const generateStaticParams = () => PATTERNS.map((p) => ({ pattern: p.slug }));

const find = async (props: Props) => {
  const { pattern } = await props.params;
  return PATTERNS.find((p) => p.slug === pattern);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const p = await find(props);
  return { title: p ? `Collocation ${p.titleEn}` : "Không tìm thấy" };
}

export default async function Page(props: Props) {
  const p = await find(props);
  if (!p) notFound();
  const items = collocationsOf(p);
  const levels = IELTS_LEVELS.filter((l) => items.some((i) => i.level === l.slug)).map((l) => ({ slug: l.slug, title: l.title }));
  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/collocations">
          <ChevronLeft aria-hidden /> Thư viện collocation
        </Link>
      </Button>
      <PageHeader eyebrow={p.titleVi} title={p.titleEn} description={p.note} />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <CollocationList items={items} levels={levels} />
      </Suspense>
    </div>
  );
}
