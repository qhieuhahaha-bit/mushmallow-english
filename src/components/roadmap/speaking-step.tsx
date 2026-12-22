"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

import { PromptStudio, type StudioPrompt } from "@/components/ai/prompt-studio";
import { Callout } from "@/components/content/callout";
import { Button } from "@/components/ui/button";

export type SpeakingPrompt = StudioPrompt & { title: string; part: string };

/** The day's speaking prompts, one at a time, with the speaking tip of the day. */
export function SpeakingStep({ prompts, tip, onDone }: { prompts: SpeakingPrompt[]; tip: string; onDone: () => void }) {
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
              {x.part}: {x.title}
            </Button>
          ))}
        </div>
      )}
      <div className="space-y-2 rounded-xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">{p.part}</p>
        <p lang="en" className="text-lg leading-8 whitespace-pre-wrap">
          {p.text}
        </p>
        {p.cueCard && (
          <ul lang="en" className="list-disc pl-6">
            {p.cueCard.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        )}
      </div>
      <PromptStudio
        key={p.slug}
        prompt={p}
        loginHref={`/login?next=${encodeURIComponent(pathname)}`}
        onDone={i === prompts.length - 1 ? onDone : undefined}
      />
    </div>
  );
}
