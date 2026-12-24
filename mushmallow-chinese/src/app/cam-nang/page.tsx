import type { Metadata } from "next";

import { GuideLink } from "@/components/handbook/guide-link";
import { PageHeader } from "@/components/layout/page-header";
import { HANDBOOK_OUTLINE } from "@/data/handbook";
import { handbookHref } from "@/lib/routes";

export const metadata: Metadata = { title: "Cẩm nang" };

export default function HandbookPage() {
  return (
    <>
      <PageHeader
        title="Cẩm nang"
        description="Kiến thức gom theo chủ đề, tra lúc nào cũng được, không cần học theo thứ tự."
      />
      <ul className="grid gap-3 xl:grid-cols-2">
        {HANDBOOK_OUTLINE.map((guide) => (
          <li key={guide.id}>
            <GuideLink guide={guide} href={handbookHref(guide.id)} />
          </li>
        ))}
      </ul>
    </>
  );
}
