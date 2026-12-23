import { ContentProvenance } from "@/components/content/review-status-badge";
import { PromptStudio } from "@/components/ai/prompt-studio";
import { PromptTask } from "@/components/ai/prompt-task";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import type { PromptFile } from "@/lib/content/schema";

/** Header, the task itself and the studio. */
export function PromptView({ prompt, levelLabel, tone }: { prompt: PromptFile; levelLabel: string; tone: React.ComponentProps<typeof Badge>["variant"] }) {
  return (
    <>
      <PageHeader
        eyebrow={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant={tone}>{levelLabel}</Badge>
            <Badge variant="butter">{prompt.skill === "writing" ? "Writing" : "Speaking"} · {prompt.task}</Badge>
          </span>
        }
        title={prompt.title}
        description="Làm bài rồi gửi cho AI chấm. Kết quả là ước lượng để tự luyện, không phải điểm thi."
      />
      <ContentProvenance meta={prompt.meta} />
      <PromptTask prompt={prompt} />
      <PromptStudio
        loginHref={`/login?next=${encodeURIComponent(`/ielts/${prompt.level}/${prompt.skill}/${prompt.slug}`)}`}
        prompt={{
          slug: prompt.slug,
          skill: prompt.skill,
          target: prompt.target,
          timeLimitMin: prompt.timeLimitMin,
        }}
      />
    </>
  );
}
