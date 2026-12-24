import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { MixedText } from "@/components/chinese/mixed-text";
import { VoiceNotice } from "@/components/chinese/speak-button";
import { Entry } from "@/components/handbook/entry";
import { GuideLink } from "@/components/handbook/guide-link";
import { Quiz } from "@/components/handbook/quiz";
import { PageHeader } from "@/components/layout/page-header";
import { HANDBOOK, HANDBOOK_OUTLINE } from "@/data/handbook";
import { handbookHref } from "@/lib/routes";

export const dynamicParams = false;

export function generateStaticParams() {
  return HANDBOOK.map(({ id }) => ({ guide: id }));
}

const findGuide = (id: string) => HANDBOOK.find((guide) => guide.id === id);

export async function generateMetadata({ params }: PageProps<"/cam-nang/[guide]">): Promise<Metadata> {
  return { title: findGuide((await params).guide)?.title };
}

const QUIZ_ID = "kiem-tra";
const jumpClass =
  "inline-flex min-h-10 items-center rounded-lg border bg-card px-3 text-sm font-medium transition-colors outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60";

export default async function GuidePage({ params }: PageProps<"/cam-nang/[guide]">) {
  const guide = findGuide((await params).guide);
  if (!guide) notFound();
  const next = HANDBOOK_OUTLINE[HANDBOOK.indexOf(guide) + 1];
  return (
    <>
      <Link
        href="/cam-nang"
        className="mb-4 inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> Cẩm nang
      </Link>
      <PageHeader title={guide.title} description={guide.summary} />
      <div className="mb-6 empty:hidden">
        <VoiceNotice />
      </div>
      {guide.intro && (
        <p className="mb-6 max-w-prose">
          <MixedText>{guide.intro}</MixedText>
        </p>
      )}
      <nav aria-label="Các phần trong trang" className="mb-10 flex flex-wrap gap-2">
        {guide.sections.map((section, i) => (
          <a key={section.title} href={`#phan-${i + 1}`} className={jumpClass}>
            {section.title}
          </a>
        ))}
        {guide.quiz && (
          <a href={`#${QUIZ_ID}`} className={`${jumpClass} border-primary text-primary`}>
            Kiểm tra nhanh
          </a>
        )}
      </nav>
      <div className="grid gap-12">
        {guide.sections.map((section, i) => (
          <section key={section.title} id={`phan-${i + 1}`} className="scroll-mt-20">
            <h2 className="mb-4 text-2xl font-bold">{section.title}</h2>
            <div className="grid gap-3">
              {section.entries.map((entry, j) => (
                <Entry key={j} entry={entry} />
              ))}
            </div>
          </section>
        ))}
        {guide.quiz && (
          <section id={QUIZ_ID} className="scroll-mt-20">
            <h2 className="mb-4 text-2xl font-bold">Kiểm tra nhanh</h2>
            <Quiz questions={guide.quiz} />
          </section>
        )}
      </div>
      {next && (
        <footer className="mt-12 border-t pt-6">
          <p className="mb-3 text-muted-foreground">Đọc tiếp</p>
          <GuideLink guide={next} href={handbookHref(next.id)} />
        </footer>
      )}
    </>
  );
}
