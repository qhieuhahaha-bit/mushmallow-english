import { ContentProvenance } from "@/components/content/review-status-badge";
import { TestView } from "@/components/ielts/test-view";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { partNumber } from "@/lib/content/ielts";
import { toPublicQuestion } from "@/lib/content/repository";
import { TEST_TYPE_LABEL, type LoadedTest } from "@/lib/content/tests";

/** Header and sitting for one test. */
export function TestPage({ test, levelLabel }: { test: LoadedTest; levelLabel: string }) {
  const sources = [...new Set(test.partFiles.flatMap((e) => e.meta.sources))];
  return (
    <>
      <PageHeader
        eyebrow={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant="sky">{levelLabel}</Badge>
            <Badge variant="butter">Full test · {TEST_TYPE_LABEL[test.testType]}</Badge>
            <span>
              {test.questionCount} câu · {test.timeLimitMin} phút
            </span>
          </span>
        }
        title={test.title}
        description={test.instructions}
      />
      <ContentProvenance meta={{ ...test.meta, sources: test.meta.sources.length ? test.meta.sources : sources }} />
        <TestView
          slug={test.slug}
          timeLimitMin={test.timeLimitMin}
          parts={test.partFiles.map((e) => ({
            slug: e.slug,
            number: partNumber(e) ?? 0,
            title: e.title,
            questions: e.questions.map(toPublicQuestion),
            passage: e.passage,
            listening: e.listening,
            study: e.study,
          }))}
        />
    </>
  );
}
