"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

import { Callout } from "@/components/content/callout";
import { SpeakingStudio } from "@/components/speaking/speaking-studio";
import { Button } from "@/components/ui/button";
import { SpeakButton } from "@/components/vocab/speak-button";
import type { StudioPrompt } from "@/lib/speaking/prompt";

/** The day's speaking prompts, one at a time, with the speaking tip of the day. */
export function SpeakingStep({ prompts, tip, onDone }: { prompts: StudioPrompt[]; tip: string; onDone: () => void }) {
  const pathname = usePathname();
  const [i, setI] = useState(0);
  const p = prompts[i];
  return (
    <div className="space-y-4">
      <Callout tone="tip" title="Áp dụng bài hôm nay">
        {tip}
      </Callout>
      {prompts.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn đề">
          {prompts.map((x, n) => (
            <Button key={x.slug} size="sm" variant={n === i ? "default" : "outline"} aria-pressed={n === i} onClick={() => setI(n)}>
              Part {x.part}: {x.title}
            </Button>
          ))}
        </div>
      )}
      <div className="space-y-2 rounded-xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">Part {p.part}</p>
        <div className="flex items-start gap-2">
          <p lang="en" className="flex-1 text-lg leading-8 whitespace-pre-wrap">
            {p.text}
          </p>
          <SpeakButton text={p.text} label="Nghe câu hỏi" />
        </div>
        {p.cueCard.length > 0 && (
          <ul lang="en" className="list-disc pl-6">
            {p.cueCard.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        )}
      </div>
      <SpeakingStudio
        key={p.slug}
        prompt={p}
        logTime={false}
        loginHref={`/login?next=${encodeURIComponent(pathname)}`}
        onDone={i === prompts.length - 1 ? onDone : undefined}
      />
    </div>
  );
}
