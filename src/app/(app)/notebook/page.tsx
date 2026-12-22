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

export const metadata: Metadata = { title: "Sổ tay của tôi" };

async function Entries() {
  const entries = await getNotebook();
  if (!entries) {
    return (
      <EmptyState
        icon={NotebookPen}
        title="Cần đăng nhập"
        description="Đăng nhập để xem sổ tay của bạn."
        action={
          <Button asChild>
            <Link href="/login?next=/notebook">Đăng nhập</Link>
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
        title="Sổ tay của tôi"
        description="Từ vựng, collocation, quy tắc, câu nói đã sửa và lỗi hay mắc. Mục chưa đánh dấu “Đã thuộc” sẽ quay lại trong Trung tâm ôn tập."
      />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Entries />
      </Suspense>
    </div>
  );
}
