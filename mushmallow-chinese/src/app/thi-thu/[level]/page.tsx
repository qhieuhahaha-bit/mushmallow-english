import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { Exam } from "@/components/exam/exam";
import { getExam } from "@/data/exams";
import { HSK_LEVELS, parseLevel } from "@/data/hsk-levels";

export const dynamicParams = false;

export function generateStaticParams() {
  return HSK_LEVELS.map((level) => ({ level: String(level) }));
}

export async function generateMetadata({ params }: PageProps<"/thi-thu/[level]">): Promise<Metadata> {
  return { title: `Đề thi thử HSK ${(await params).level}` };
}

export default async function ExamPage({ params }: PageProps<"/thi-thu/[level]">) {
  const level = parseLevel((await params).level);
  const exam = level === null ? undefined : getExam(level);
  if (!exam) notFound();
  return (
    <>
      <Link
        href="/thi-thu"
        className="mb-3 inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> Thi thử
      </Link>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Đề thi thử HSK {exam.level}</h1>
      <Exam exam={exam} />
    </>
  );
}
