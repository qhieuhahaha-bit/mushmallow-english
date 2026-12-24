"use client";

import { useState } from "react";
import { Check } from "lucide-react";

import { SpeakButton } from "@/components/chinese/speak-button";
import { WritingPad, type WritingPhase } from "@/components/lesson/writing-pad";
import { recordWriting } from "@/lib/progress";
import { useSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";
import type { Word } from "@/types/content";

export function WritingTab({ words }: { words: Word[] }) {
  const { showPinyin } = useSettings();
  const characters = [...new Set(words.flatMap((word) => word.hanzi.match(/\p{Script=Han}/gu) ?? []))];
  const [selected, setSelected] = useState(characters[0] ?? "");
  const [written, setWritten] = useState<string[]>([]);
  const [phase, setPhase] = useState<WritingPhase>("watch");
  // A writing round goes on until the learner asks to watch, so the other characters stay hidden too.
  const testing = phase !== "watch";
  const at = characters.indexOf(selected);
  const next = [...characters.slice(at + 1), ...characters.slice(0, at)].find((c) => !written.includes(c));
  const select = (character: string) => {
    setSelected(character);
    if (testing) setPhase("write");
  };
  const used = words.filter((word) => word.hanzi.includes(selected));

  return (
    <div data-writing={testing || undefined} className="grid gap-8 md:grid-cols-[auto_1fr]">
      <WritingPad
        key={selected}
        character={selected}
        phase={phase}
        onPhase={(to) => {
          setPhase(to);
          if (to === "done" && !written.includes(selected)) {
            setWritten([...written, selected]);
            recordWriting();
          }
        }}
        onNext={next === undefined ? undefined : () => select(next)}
      />
      <div className="grid content-start gap-6">
        <section>
          <h2 className="mb-3 font-semibold">
            Chọn chữ{" "}
            <span className="font-normal text-muted-foreground">
              (đã viết {written.length}/{characters.length})
            </span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {characters.map((character, i) => (
              <button
                key={character}
                type="button"
                lang={testing ? undefined : "zh-CN"}
                aria-label={testing ? `Chữ số ${i + 1}` : undefined}
                aria-pressed={character === selected}
                onClick={() => select(character)}
                className={cn(
                  "relative size-13 rounded-lg border bg-card text-2xl font-medium transition-colors outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60",
                  testing && "text-lg text-muted-foreground",
                  character === selected && "border-2 border-primary",
                )}
              >
                {testing ? i + 1 : character}
                {written.includes(character) && (
                  <span className="absolute -top-1.5 -right-1.5 rounded-full bg-primary p-0.5 text-primary-foreground">
                    <Check className="size-3" aria-label="đã viết" />
                  </span>
                )}
              </button>
            ))}
          </div>
        </section>
        <section>
          <h2 className="mb-3 font-semibold">{testing ? "Chữ cần viết là ô ■" : "Có trong từ"}</h2>
          <ul className="grid gap-3">
            {used.map((word) => (
              <li key={word.id} className="flex items-center gap-3">
                <SpeakButton text={word.hanzi} label={testing ? "Nghe từ cần viết" : undefined} />
                <p>
                  <span lang="zh-CN" className="text-xl font-medium">
                    {testing
                      ? [...word.hanzi].map((c, i) => (
                          <span key={i} className={c === selected ? "font-bold text-primary" : "text-muted-foreground"}>
                            {c === selected ? (phase === "done" ? c : "■") : "□"}
                          </span>
                        ))
                      : word.hanzi}
                  </span>{" "}
                  {showPinyin && (
                    <span lang="zh-Latn-pinyin" className="text-primary">
                      {word.pinyin}
                    </span>
                  )}
                  <span className="block text-sm text-muted-foreground">{word.meaning}</span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
