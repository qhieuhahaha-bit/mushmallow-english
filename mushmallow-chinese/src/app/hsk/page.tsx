import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { StageList } from "@/components/stage-list";
import { STAGES } from "@/data/levels";

export const metadata: Metadata = { title: "HSK 1–4" };

export default function HskPage() {
  return (
    <>
      <PageHeader title="HSK 1–4" description="Chọn cấp độ để xem danh sách bài học." />
      <StageList stages={STAGES.filter((stage) => stage.level !== null)} />
    </>
  );
}
