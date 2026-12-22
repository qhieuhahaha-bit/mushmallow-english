import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft } from "lucide-react";

import { Callout } from "@/components/content/callout";
import { PageHeader } from "@/components/page-header";
import { AreaDiagnosis } from "@/components/roadmap/area-table";
import { PlacementRunner } from "@/components/roadmap/placement-runner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getBundle, toPublicQuestion } from "@/lib/content/repository";
import { areaOfQuestions, daysByArea, getRoadmap } from "@/lib/content/roadmap";
import { getRoadmapResults } from "@/lib/learning/roadmap";

export const metadata: Metadata = { title: "Kiểm tra đầu vào · Lộ trình 90 ngày" };

async function LastResult() {
  const last = (await getRoadmapResults())?.placement;
  if (!last) return null;
  return (
    <Card>
      <h2 className="text-xl font-semibold">
        Kết quả gần nhất: {last.score}/{last.max} câu đúng
      </h2>
      <p className="text-sm text-muted-foreground">
        Làm ngày {new Date(last.at).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}. Nếu bạn làm lại, báo cáo
        cuối khoá vẫn so với lần làm đầu tiên.
      </p>
      <AreaDiagnosis results={last.areas} daysByArea={daysByArea()} />
    </Card>
  );
}

export default function PlacementPage() {
  const map = getRoadmap();
  const test = getBundle().exercises.find((e) => e.slug === map.placement)!;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/roadmap">
          <ChevronLeft aria-hidden /> Lộ trình 90 ngày
        </Link>
      </Button>
      <PageHeader
        eyebrow={`${test.questions.length} câu · khoảng 15 phút`}
        title="Kiểm tra đầu vào"
        description={`Kiểm tra ${map.areas.length} mảng ngữ pháp và từ vựng để biết nên ưu tiên phần nào.`}
      />
      <Callout tone="remember" title="Đây không phải bài thi IELTS">
        Kết quả là chẩn đoán để sắp xếp việc học, không quy đổi ra band. Bạn làm một mạch, không tra từ điển; câu không chắc
        thì cứ để trống.
      </Callout>
      <Suspense fallback={null}>
        <LastResult />
      </Suspense>
      <PlacementRunner
        slug={test.slug}
        questions={test.questions.map(toPublicQuestion)}
        areas={map.areas}
        tagOf={areaOfQuestions(test.slug)}
        daysByArea={daysByArea()}
      />
    </div>
  );
}
