"use client";

import { useState } from "react";
import { Check } from "lucide-react";

import { SpeakButton } from "@/components/chinese/speak-button";
import { WritingPad } from "@/components/lesson/writing-pad";
import { useSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";
import type { Word } from "@/types/content";

export function WritingTab({ words }: { words: Word[] }) {
  const { showPinyin } = useSettings();
  const characters = [...new Set(words.flatMap((word) => word.hanzi.match(/\p{Script=Han}/gu) ?? []))];
  const [selected, setSelected] = useState(characters[0] ?? "");
  const [written, setWritten] = useState<string[]>([]);
  const used = words.filter((word) => word.hanzi.includes(selected));

  return (
    <div className="grid gap-8 md:grid-cols-[auto_1fr]">
      <WritingPad
        key={selected}
        character={selected}
        onWritten={() => setWritten((list) => (list.includes(selected) ? list : [...list, selected]))}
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
            {characters.map((character) => (
              <button
                key={character}
                type="button"
                lang="zh-CN"
                aria-pressed={character === selected}
                onClick={() => setSelected(character)}
                className={cn(
                  "relative size-13 rounded-lg border bg-card text-2xl font-medium transition-colors outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60",
                  character === selected && "border-2 border-primary",
                )}
              >
                {character}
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
          <h2 className="mb-3 font-semibold">Có trong từ</h2>
          <ul className="grid gap-3">
            {used.map((word) => (
              <li key={word.id} className="flex items-center gap-3">
                <SpeakButton text={word.hanzi} />
                <p>
                  <span lang="zh-CN" className="text-xl font-medium">
                    {word.hanzi}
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
