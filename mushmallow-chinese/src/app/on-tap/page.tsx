import type { Metadata } from "next";

import { VoiceNotice } from "@/components/chinese/speak-button";
import { PageHeader } from "@/components/layout/page-header";
import { MistakesCard } from "@/components/mistakes/mistakes-card";
import { Review } from "@/components/srs/review";

export const metadata: Metadata = { title: "Ôn tập" };

export default function Page() {
  return (
    <>
      <PageHeader title="Ôn tập" description="Lật thẻ từ vựng theo lịch lặp lại ngắt quãng." />
      <div className="mb-6 empty:hidden">
        <VoiceNotice />
      </div>
      <Review />
      <MistakesCard />
    </>
  );
}
