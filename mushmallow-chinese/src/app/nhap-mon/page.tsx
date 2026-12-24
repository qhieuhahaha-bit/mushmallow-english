import type { Metadata } from "next";

import { SectionList } from "@/components/foundation/section-list";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Nhập môn" };

export default function FoundationPage() {
  return (
    <>
      <PageHeader title="Nhập môn" description="Học lần lượt 5 phần này trước khi vào HSK 1." />
      <SectionList />
    </>
  );
}
