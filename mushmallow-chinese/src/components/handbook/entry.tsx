import { X } from "lucide-react";

import { ChineseSentence } from "@/components/chinese/chinese-sentence";
import { MixedText } from "@/components/chinese/mixed-text";
import { SampleChip } from "@/components/chinese/sample-chip";
import type { HandbookEntry } from "@/types/handbook";

export function Entry({ entry }: { entry: HandbookEntry }) {
  const { title, pinyin, hanViet, meaning, note, wrong, examples, samples } = entry;
  return (
    <article className="rounded-xl border bg-card p-4 sm:p-5">
      {title && (
        <h3 className={pinyin ? "text-2xl font-medium" : "text-lg font-semibold"}>
          <MixedText>{title}</MixedText>
        </h3>
      )}
      {pinyin && (
        <p lang="zh-Latn-pinyin" className="font-medium text-primary">
          {pinyin}
        </p>
      )}
      {meaning && (
        <p className="font-medium">
          <MixedText>{meaning}</MixedText>
        </p>
      )}
      {hanViet && <p className="text-sm text-muted-foreground">Hán Việt: {hanViet}</p>}
      {note && (
        <p className="mt-2 max-w-prose">
          <MixedText>{note}</MixedText>
        </p>
      )}
      {wrong && (
        <p className="mt-4 flex items-start gap-3 text-seal">
          <span className="grid size-10 shrink-0 place-items-center">
            <X className="size-5" aria-label="Sai:" />
          </span>
          <s lang="zh-CN" className="pt-1.5 text-xl leading-snug">
            {wrong}
          </s>
        </p>
      )}
      {examples && (
        <ul className="mt-4 grid gap-4 first:mt-0">
          {examples.map((example) => (
            <li key={example.hanzi}>
              <ChineseSentence sentence={example} />
            </li>
          ))}
        </ul>
      )}
      {samples && (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {samples.map((sample) => (
            <SampleChip key={sample.hanzi} sample={sample} className="border-transparent bg-muted" />
          ))}
        </div>
      )}
    </article>
  );
}
