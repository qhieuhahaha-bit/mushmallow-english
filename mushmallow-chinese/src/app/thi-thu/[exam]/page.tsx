import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { Exam } from "@/components/exam/exam";
import { EXAMS } from "@/data/exams";
import { examSlug, examTitle } from "@/lib/exam";

export const dynamicParams = false;

export function generateStaticParams() {
  return EXAMS.map((exam) => ({ exam: examSlug(exam) }));
}

async function findExam(params: PageProps<"/thi-thu/[exam]">["params"]) {
  const slug = (await params).exam;
  return EXAMS.find((exam) => examSlug(exam) === slug) ?? notFound();
}

export async function generateMetadata({ params }: PageProps<"/thi-thu/[exam]">): Promise<Metadata> {
  return { title: `Thi thử ${examTitle(await findExam(params))}` };
}

export default async function ExamPage({ params }: PageProps<"/thi-thu/[exam]">) {
  const exam = await findExam(params);
  return (
    <>
      <Link
        href="/thi-thu"
        className="mb-3 inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> Thi thử
      </Link>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Thi thử {examTitle(exam)}</h1>
      <Exam key={exam.id} exam={exam} />
    </>
  );
}
