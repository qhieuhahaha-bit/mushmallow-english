import type { Metadata } from "next";

import { EmptyState, PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Ôn tập" };

export default function Page() {
  return (
    <>
      <PageHeader title="Ôn tập" description="Lật thẻ từ vựng theo lịch lặp lại ngắt quãng." />
      <EmptyState title="Chưa có thẻ nào để ôn">
        Phần ôn tập đang được xây dựng. Từ bạn học trong các bài HSK sẽ được đưa vào đây.
      </EmptyState>
    </>
  );
}
