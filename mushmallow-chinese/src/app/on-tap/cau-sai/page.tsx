import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { VoiceNotice } from "@/components/chinese/speak-button";
import { PageHeader } from "@/components/layout/page-header";
import { Notebook } from "@/components/mistakes/notebook";

export const metadata: Metadata = { title: "Sổ câu sai" };

export default function MistakesPage() {
  return (
    <>
      <Link
        href="/on-tap"
        className="mb-4 inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> Ôn tập
      </Link>
      <PageHeader title="Sổ câu sai" description="Câu nào làm sai sẽ tự vào đây, làm đúng thì ra khỏi sổ." />
      <div className="mb-6 empty:hidden">
        <VoiceNotice />
      </div>
      <Notebook />
    </>
  );
}
