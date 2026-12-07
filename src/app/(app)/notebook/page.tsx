import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NotebookPen } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { NotebookList } from "@/components/vocab/notebook-list";
import { getNotebook } from "@/lib/learning/vocab";

export const metadata: Metadata = { title: "Sổ từ vựng" };

async function Entries() {
  const entries = await getNotebook();
  if (!entries) {
    return <EmptyState icon={NotebookPen} title="Cần đăng nhập" description="Đăng nhập để xem sổ từ của bạn." />;
  }
  if (entries.length === 0) {
    return (
      <EmptyState
        icon={NotebookPen}
        title="Sổ từ đang trống"
        description="Bấm “Lưu vào sổ” trên thẻ từ ở bất kỳ bài từ vựng nào để thêm từ vào đây."
        action={
          <Button asChild variant="sage">
            <Link href="/ielts/beginner/vocabulary">Xem từ vựng IELTS</Link>
          </Button>
        }
      />
    );
  }
  return <NotebookList entries={entries} />;
}

export default function Page() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Cá nhân"
        title="Sổ từ vựng"
        description="Các từ, collocation và phrasal verb bạn đã lưu, kèm ghi chú riêng. Ôn chúng bằng flashcard ngay trên trang này."
      />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Entries />
      </Suspense>
    </div>
  );
}
