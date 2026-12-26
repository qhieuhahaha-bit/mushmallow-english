import Link from "next/link";

import { ContentProvenance } from "@/components/content/review-status-badge";
import { FoundationTestView } from "@/components/exam/foundation-test-view";
import { TestView } from "@/components/ielts/test-view";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { partNumber } from "@/lib/content/ielts";
import { mockOfTest } from "@/lib/content/mocks";
import { publicQuestions } from "@/lib/content/repository";
import { programOfLevel } from "@/lib/content/schema";
import { TEST_TYPE_LABEL, type LoadedTest } from "@/lib/content/tests";

/** Header and sitting for one test; IELTS tests use the part-by-part layout, school tests one paper. */
export function TestPage({ test, levelLabel }: { test: LoadedTest; levelLabel: string }) {
  const sources = [...new Set(test.partFiles.flatMap((e) => e.meta.sources))];
  const ielts = programOfLevel(test.level) === "ielts";
  const mock = mockOfTest(test.slug);
  return (
    <>
      <PageHeader
        eyebrow={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant={ielts ? "sky" : "sage"}>{levelLabel}</Badge>
            <Badge variant="butter">
              {ielts ? `Full test · ${TEST_TYPE_LABEL[test.testType]}` : TEST_TYPE_LABEL[test.testType]}
            </Badge>
            <span>
              {test.questionCount} câu · {test.timeLimitMin} phút
            </span>
          </span>
        }
        title={test.title}
        description={test.instructions}
      />
      <ContentProvenance meta={{ ...test.meta, sources: test.meta.sources.length ? test.meta.sources : sources }} />
      {mock && (
        <p className="text-sm">
          Đề này là một phần của{" "}
          <Link href={`/tests/mock/${mock.slug}`} className="font-medium underline underline-offset-4">
            {mock.title}
          </Link>{" "}
          (đủ 4 kỹ năng).
        </p>
      )}
      {ielts ? (
        <TestView
          slug={test.slug}
          timeLimitMin={test.timeLimitMin}
          parts={test.partFiles.map((e) => ({
            slug: e.slug,
            number: partNumber(e) ?? 0,
            title: e.title,
            questions: publicQuestions(e),
            passage: e.passage,
            listening: e.listening,
            study: e.study,
          }))}
        />
      ) : (
        <FoundationTestView
          slug={test.slug}
          timeLimitMin={test.timeLimitMin}
          sections={test.partFiles.map((e) => ({
            slug: e.slug,
            title: e.title,
            instructions: e.instructions,
            passage: e.passage,
            listening: e.listening,
            questions: publicQuestions(e),
          }))}
        />
      )}
    </>
  );
}
