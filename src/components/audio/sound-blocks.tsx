"use client";

import { Play, Volume2 } from "lucide-react";

import { useSpeak, useSpeechSupported } from "@/components/vocab/speak-button";
import { Button } from "@/components/ui/button";
import type { Block } from "@/lib/content/schema";
import { cn } from "@/lib/utils";

type SoundItem = { text: string; ipa: string; vi?: string };

/** A word chip: click anywhere on it to hear the word. */
function SoundChip({ item, supported }: { item: SoundItem; supported: boolean }) {
  const { playing, play } = useSpeak();
  const body = (
    <>
      {supported && <Volume2 className={cn("size-4 shrink-0 text-sky-ink", playing && "animate-pulse")} aria-hidden />}
      <span className="min-w-0 text-left">
        <span lang="en" className="font-semibold">
          {item.text}
        </span>{" "}
        <span className="ipa text-muted-foreground">{item.ipa}</span>
        {item.vi && <span className="block text-xs text-muted-foreground">{item.vi}</span>}
      </span>
    </>
  );
  const cls = "flex w-full items-center gap-2 rounded-lg border bg-card px-3 py-2";
  if (!supported) return <div className={cls}>{body}</div>;
  return (
    <button
      type="button"
      onClick={() => play(item.text)}
      aria-label={`Nghe: ${item.text}`}
      className={cn(
        cls,
        "transition-colors outline-none hover:bg-sky-soft focus-visible:ring-[3px] focus-visible:ring-ring/50",
        playing && "border-sky bg-sky-soft",
      )}
    >
      {body}
    </button>
  );
}

export function SoundsBlockView({ block }: { block: Extract<Block, { type: "sounds" }> }) {
  const supported = useSpeechSupported();
  return (
    <section className="space-y-2 rounded-xl border bg-sky-soft/40 p-4">
      {(block.title || block.sound) && (
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          {block.sound && (
            <span className="ipa rounded-md bg-card px-2 py-0.5 text-lg text-sky-ink">{block.sound}</span>
          )}
          {block.title}
        </p>
      )}
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {block.items.map((item) => (
          <li key={item.text}>
            <SoundChip item={item} supported={supported} />
          </li>
        ))}
      </ul>
      {supported && <p className="text-xs text-muted-foreground">Bấm vào từ để nghe, rồi đọc to theo.</p>}
    </section>
  );
}

export function MinimalPairsView({ block }: { block: Extract<Block, { type: "minimal_pairs" }> }) {
  const supported = useSpeechSupported();
  const { play } = useSpeak();
  return (
    <section className="space-y-2">
      {block.title && <p className="font-semibold">{block.title}</p>}
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-sky-soft text-sky-ink">
              <th scope="col" className="ipa px-3 py-2 text-left text-base font-semibold">
                {block.headers[0]}
              </th>
              <th scope="col" className="ipa px-3 py-2 text-left text-base font-semibold">
                {block.headers[1]}
              </th>
              {supported && (
                <th scope="col" className="px-3 py-2 text-right font-semibold">
                  <span className="sr-only">Nghe cả cặp</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {block.pairs.map(([a, b]) => (
              <tr key={a.text + b.text} className="border-t align-middle">
                <td className="p-2">
                  <SoundChip item={a} supported={supported} />
                </td>
                <td className="p-2">
                  <SoundChip item={b} supported={supported} />
                </td>
                {supported && (
                  <td className="p-2 text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => play(`${a.text}. ${b.text}.`, "en-GB", 0.75)}
                      aria-label={`Nghe cả cặp: ${a.text}, ${b.text}`}
                    >
                      <Play aria-hidden /> Cả cặp
                    </Button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
