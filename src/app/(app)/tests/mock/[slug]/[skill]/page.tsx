import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import { PromptStudio } from "@/components/ai/prompt-studio";
import { PromptTask } from "@/components/ai/prompt-task";
import { SittingClock } from "@/components/mock/sitting-clock";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { aiConfigured } from "@/lib/ai/provider";
import { markingBrief } from "@/lib/content/marking-brief";
import { allMocks, findMock, mockParts } from "@/lib/content/mocks";
import { findIeltsLevel } from "@/lib/navigation";

type Props = PageProps<"/tests/mock/[slug]/[skill]">;

const PAPER = {
  writing: {
    title: "Writing",
    minutes: 60,
    description:
      "Task 1 nên làm khoảng 20 phút, Task 2 khoảng 40 phút. Task 2 tính điểm gấp đôi Task 1. Bài được lưu trên máy này khi bạn viết.",
  },
  speaking: {
    title: "Speaking",
    minutes: 14,
    description:
      "Part 1 khoảng 4–5 phút, Part 2 chuẩn bị 1 phút rồi nói tối đa 2 phút, Part 3 khoảng 4–5 phút. Trả lời lần lượt từng câu hỏi trong thẻ.",
  },
} as const;
type Skill = keyof typeof PAPER;

const NOUN = { task: "Task", part: "Part" } as const;
const label = (task: string) => `${NOUN[task.slice(0, 4) as keyof typeof NOUN]} ${task.at(-1)}`;

export function generateStaticParams() {
  return allMocks().flatMap((m) => Object.keys(PAPER).map((skill) => ({ slug: m.slug, skill })));
}

async function load(props: Props) {
  const { slug, skill } = await props.params;
  const mock = findMock(slug);
  return mock && Object.hasOwn(PAPER, skill) ? { mock, skill: skill as Skill } : null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const r = await load(props);
  return { title: r ? `${PAPER[r.skill].title} · ${r.mock.title}` : "Không tìm thấy đề" };
}

/** The Writing or Speaking paper of a full mock: one clock, a tab per task or part. */
export default async function Page(props: Props) {
  const r = await load(props);
  if (!r) notFound();
  const { mock, skill } = r;
  const paper = PAPER[skill];
  const prompts = mockParts(mock)[skill];
  const here = `/tests/mock/${mock.slug}/${skill}`;
  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href={`/tests/mock/${mock.slug}`}>
          <ChevronLeft aria-hidden /> {mock.title}
        </Link>
      </Button>
      <PageHeader eyebrow={`IELTS ${findIeltsLevel(mock.level)?.title} · ${mock.title}`} title={paper.title} description={paper.description} />
      <SittingClock id={`${mock.slug}-${skill}`} minutes={paper.minutes} />
      <Tabs defaultValue={prompts[0].slug} className="space-y-4">
        <TabsList>
          {prompts.map((p) => (
            <TabsTrigger key={p.slug} value={p.slug}>
              {label(p.task)}
            </TabsTrigger>
          ))}
        </TabsList>
        {prompts.map((p) => (
          // Kept mounted, so an answer and its marking stay when the learner changes tab.
          <TabsContent key={p.slug} value={p.slug} forceMount className="space-y-6 data-[state=inactive]:hidden">
            <PromptTask prompt={p} />
            <PromptStudio
              aiEnabled={aiConfigured()}
              loginHref={`/login?next=${encodeURIComponent(here)}`}
              prompt={{ slug: p.slug, skill: p.skill, target: p.target, timeLimitMin: p.timeLimitMin, brief: markingBrief(p) }}
            />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
