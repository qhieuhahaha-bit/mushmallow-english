import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft } from "lucide-react";

import { Callout } from "@/components/content/callout";
import { ContentProvenance } from "@/components/content/review-status-badge";
import { MockBoard } from "@/components/mock/mock-board";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { allMocks, findMock } from "@/lib/content/mocks";
import type { MockFile } from "@/lib/content/schema";
import { getMockBands } from "@/lib/learning/mock-bands";
import { findIeltsLevel } from "@/lib/navigation";

type Props = PageProps<"/tests/mock/[slug]">;

export function generateStaticParams() {
  return allMocks().map((m) => ({ slug: m.slug }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const m = findMock((await props.params).slug);
  return { title: m ? `${m.title} · IELTS ${findIeltsLevel(m.level)?.title}` : "Không tìm thấy đề" };
}

async function Board({ mock }: { mock: MockFile }) {
  return <MockBoard slug={mock.slug} mock={mock} saved={await getMockBands(mock)} />;
}

export default async function Page(props: Props) {
  const mock = findMock((await props.params).slug);
  if (!mock) notFound();
  const level = findIeltsLevel(mock.level);
  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/tests/ielts">
          <ChevronLeft aria-hidden /> Đề IELTS
        </Link>
      </Button>
      <PageHeader
        eyebrow={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant="sky">IELTS {level?.title}</Badge>
            <Badge variant="butter">Full mock</Badge>
            <span>4 kỹ năng · khoảng 2 giờ 55 phút</span>
          </span>
        }
        title={mock.title}
        description="Đủ bốn kỹ năng như một kỳ thi. Nên làm lần lượt từ trên xuống; bận thì nghỉ giữa các phần, kết quả từng phần vẫn được giữ."
      />
      <ContentProvenance meta={mock.meta} />
      <Suspense fallback={<Skeleton className="h-72 w-full rounded-xl" />}>
        <Board mock={mock} />
      </Suspense>
      <Callout tone="info" title="Cách tính điểm">
        Listening và Reading có band ngay khi nộp. Với Writing và Speaking, bấm “Chép bài để nhờ AI chấm”, dán
        sang AI bạn hay dùng rồi nhập band nhận được; AI chưa đánh giá được phát âm. Mọi band ở đây là ước lượng để tự luyện, không thay điểm thi thật.
      </Callout>
    </div>
  );
}
