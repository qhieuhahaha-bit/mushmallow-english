import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Placement } from "@/components/placement/placement";

export const metadata: Metadata = { title: "Kiểm tra đầu vào" };

export default function PlacementPage() {
  return (
    <>
      <Link href="/hsk" className="mb-4 inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> HSK 1–9
      </Link>
      <PageHeader
        title="Kiểm tra đầu vào"
        description="Đã học một ít rồi? Làm bài ngắn này để biết nên học từ cấp nào."
      />
      <Placement />
    </>
  );
}
