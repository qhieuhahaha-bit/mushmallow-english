import type { Metadata } from "next";

import { EmptyState, PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Ôn tập" };

export default function Page() {
  return (
    <>
      <PageHeader title="Ôn tập" description="Lật thẻ từ vựng theo lịch lặp lại ngắt quãng." />
      <EmptyState title="Sắp có">
        Phần ôn tập đang được xây dựng. Từ bạn học trong các bài HSK đã được lưu lại để ôn ở đây.
      </EmptyState>
    </>
  );
}
