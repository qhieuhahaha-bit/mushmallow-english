import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import { TestTypeGrid } from "@/components/exam/test-list";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { FOUNDATION_TEST_TYPES, testsForLevel } from "@/lib/content/tests";
import { GRADES, isGrade } from "@/lib/navigation";

type Props = PageProps<"/tests/foundation/[grade]">;

export function generateStaticParams() {
  return GRADES.map((g) => ({ grade: String(g) }));
}

async function gradeOf(props: Props) {
  const n = Number((await props.params).grade);
  return isGrade(n) ? n : null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const g = await gradeOf(props);
  return { title: g ? `Đề kiểm tra lớp ${g}` : "Không tìm thấy" };
}

export default async function Page(props: Props) {
  const g = await gradeOf(props);
  if (!g) notFound();
  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/tests">
          <ChevronLeft aria-hidden /> Test Center
        </Link>
      </Button>
      <PageHeader
        eyebrow="English Foundation"
        title={`Đề kiểm tra lớp ${g}`}
        description={
          g === 6
            ? "Theo dạng đề quen thuộc ở Hà Nội: trắc nghiệm phát âm, từ vựng, ngữ pháp, biển báo, đọc hiểu, cùng phần viết ngắn (dạng đúng của từ, viết lại câu)."
            : g <= 9
              ? "Theo dạng đề quen thuộc ở Hà Nội, thêm phần nghe: nghe, phát âm, từ vựng, ngữ pháp, biển báo, đọc hiểu, cùng phần viết ngắn (dạng đúng của từ, viết lại câu)."
              : "Theo các dạng bài của đề tốt nghiệp THPT từ 2025: điền từ vào thông báo, sắp xếp câu, điền mệnh đề vào đoạn văn, đọc hiểu; thêm phần nghe, phát âm, từ vựng, ngữ pháp và viết ngắn."
        }
      />
      <TestTypeGrid types={FOUNDATION_TEST_TYPES} tests={testsForLevel(`g${g}`)} />
    </div>
  );
}
