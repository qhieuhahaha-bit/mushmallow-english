import { ContentProvenance } from "@/components/content/review-status-badge";
import { PromptStudio } from "@/components/ai/prompt-studio";
import { SpeakingStudio } from "@/components/speaking/speaking-studio";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { SpeakButton } from "@/components/vocab/speak-button";
import type { PromptFile } from "@/lib/content/schema";
import { toStudioPrompt } from "@/lib/speaking/content";

/** Header, the task itself (with its table, if any) and the studio. */
export function PromptView({ prompt, levelLabel, tone }: { prompt: PromptFile; levelLabel: string; tone: React.ComponentProps<typeof Badge>["variant"] }) {
  const loginHref = `/login?next=${encodeURIComponent(`/ielts/${prompt.level}/${prompt.skill}/${prompt.slug}`)}`;
  return (
    <>
      <PageHeader
        eyebrow={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant={tone}>{levelLabel}</Badge>
            <Badge variant="butter">{prompt.skill === "writing" ? "Writing" : "Speaking"} · {prompt.task.replace("part", "Part ").replace("task", "Task ")}</Badge>
          </span>
        }
        title={prompt.title}
        description={
          prompt.skill === "speaking"
            ? "Ghi âm bao nhiêu lần tuỳ ý, xem lại văn bản rồi gửi phân tích. Kết quả là ước lượng của AI, không phải điểm thi."
            : "Làm bài rồi gửi cho AI chấm. Kết quả là ước lượng để tự luyện, không phải điểm thi."
        }
      />
      <ContentProvenance meta={prompt.meta} />
      <section aria-label="Đề bài" className="space-y-3 rounded-xl border bg-card p-5">
        <div className="flex items-start gap-2">
          <p lang="en" className="flex-1 text-lg leading-8 whitespace-pre-wrap">
            {prompt.text}
          </p>
          {prompt.skill === "speaking" && <SpeakButton text={prompt.text} label="Nghe câu hỏi" />}
        </div>
        {prompt.cueCard && (
          <ul lang="en" className="list-disc pl-6">
            {prompt.cueCard.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        )}
        {prompt.visual && (
          <div className="overflow-x-auto">
            <table lang="en" className="w-full text-sm">
              <caption className="pb-2 text-left font-medium">{prompt.visual.caption}</caption>
              <thead>
                <tr>
                  {prompt.visual.headers.map((h) => (
                    <th key={h} scope="col" className="border-b px-3 py-2 text-left">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {prompt.visual.rows.map((row) => (
                  <tr key={row[0]}>
                    {row.map((c, i) => (i === 0 ? <th key={i} scope="row" className="border-b px-3 py-2 text-left font-normal">{c}</th> : <td key={i} className="border-b px-3 py-2">{c}</td>))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {prompt.skill === "speaking" ? (
        <SpeakingStudio loginHref={loginHref} prompt={toStudioPrompt(prompt)} />
      ) : (
        <PromptStudio
          loginHref={loginHref}
          prompt={{ slug: prompt.slug, text: prompt.text, visual: prompt.visual, target: prompt.target, timeLimitMin: prompt.timeLimitMin }}
        />
      )}
    </>
  );
}
