"use client";

import { ChineseSentence } from "@/components/chinese/chinese-sentence";
import { SpeakButton } from "@/components/chinese/speak-button";
import { useSettings } from "@/lib/settings";
import type { PartOfSpeech, Word } from "@/types/content";

const POS_LABELS: Record<PartOfSpeech, string> = {
  noun: "danh từ",
  verb: "động từ",
  adjective: "tính từ",
  adverb: "phó từ",
  pronoun: "đại từ",
  numeral: "số từ",
  measure: "lượng từ",
  preposition: "giới từ",
  conjunction: "liên từ",
  particle: "trợ từ",
  interjection: "thán từ",
  phrase: "cụm từ",
};

export function WordsTab({ words }: { words: Word[] }) {
  const { showPinyin } = useSettings();
  return (
    <ul className="grid gap-3">
      {words.map((word) => (
        <li key={word.id} className="grid gap-4 rounded-xl border bg-card p-4 sm:p-5 md:grid-cols-[2fr_3fr] md:gap-8">
          <div className="flex items-start gap-3">
            <SpeakButton text={word.hanzi} className="mt-1" />
            <div className="min-w-0">
              <h2 lang="zh-CN" className="text-4xl leading-tight font-medium">
                {word.hanzi}
              </h2>
              {showPinyin && (
                <p lang="zh-Latn-pinyin" className="text-lg font-medium text-primary">
                  {word.pinyin}
                </p>
              )}
              <p className="font-semibold">{word.meaning}</p>
              <p className="text-sm text-muted-foreground">
                {word.pos.map((pos) => POS_LABELS[pos]).join(", ")}
                {word.hanViet && `; Hán Việt: ${word.hanViet}`}
              </p>
            </div>
          </div>
          <ChineseSentence
            sentence={word.example}
            className="border-t pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-8"
          />
        </li>
      ))}
    </ul>
  );
}
