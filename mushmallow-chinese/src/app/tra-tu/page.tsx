import type { Metadata } from "next";

import { VoiceNotice } from "@/components/chinese/speak-button";
import { Dictionary } from "@/components/dictionary/dictionary";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Tra từ" };

export default function DictionaryPage() {
  return (
    <>
      <PageHeader title="Tra từ" description="Tìm trong toàn bộ từ vựng của app, kèm câu ví dụ và bài học dạy từ đó." />
      <div className="mb-6 empty:hidden">
        <VoiceNotice />
      </div>
      <Dictionary />
    </>
  );
}
