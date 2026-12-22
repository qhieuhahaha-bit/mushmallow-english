import type { Metadata } from "next";

import { EmptyState, PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Thi thử" };

export default function Page() {
  return (
    <>
      <PageHeader title="Thi thử" description="Đề tổng hợp có tính giờ cho HSK 1–4, gồm nghe hiểu và đọc hiểu." />
      <EmptyState title="Chưa có đề thi">Phòng thi thử đang được xây dựng.</EmptyState>
    </>
  );
}
