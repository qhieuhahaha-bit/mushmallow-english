"use client";

import { ChineseSentence } from "@/components/chinese/chinese-sentence";
import { SpeakButton } from "@/components/chinese/speak-button";
import { useSettings } from "@/lib/settings";
import type { PartOfSpeech, Word, WordLink, WordNote } from "@/types/content";

export const POS_LABELS: Record<PartOfSpeech, string> = {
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

function LinkRow({ label, words }: { label: string; words: WordLink[] }) {
  const { showPinyin } = useSettings();
  if (words.length === 0) return null;
  return (
    <div className="grid gap-x-4 gap-y-1 sm:grid-cols-[6.5rem_1fr]">
      <dt className="text-sm leading-7 text-muted-foreground">{label}</dt>
      <dd>
        <ul className="flex flex-wrap gap-x-5 gap-y-1">
          {words.map((word) => (
            <li key={word.id}>
              <span lang="zh-CN" className="text-lg font-medium">
                {word.hanzi}
              </span>{" "}
              {showPinyin && (
                <span lang="zh-Latn-pinyin" className="text-sm text-primary">
                  {word.pinyin}
                </span>
              )}{" "}
              <span className="text-sm text-muted-foreground">{word.meaning}</span>
            </li>
          ))}
        </ul>
      </dd>
    </div>
  );
}

function Notes({ word, note }: { word: Word; note: WordNote }) {
  const { antonyms, synonyms, measures, family, sentences } = note;
  if (![antonyms, synonyms, measures, family, sentences].some((list) => list.length > 0)) return null;
  return (
    <div className="grid gap-3 border-t pt-4 md:col-span-2">
      <dl className="grid gap-3 empty:hidden">
        <LinkRow label="Trái nghĩa" words={antonyms} />
        <LinkRow label="Gần nghĩa" words={synonyms} />
        {measures.length > 0 && (
          <div className="grid gap-x-4 gap-y-1 sm:grid-cols-[6.5rem_1fr]">
            <dt className="text-sm leading-7 text-muted-foreground">Lượng từ</dt>
            <dd lang="zh-CN" className="text-lg font-medium">
              {measures.map((measure) => `一${measure}${word.hanzi}`).join("、")}
            </dd>
          </div>
        )}
        <LinkRow label="Từ cùng chữ" words={family} />
      </dl>
      {sentences.length > 0 && (
        <details>
          <summary className="w-fit cursor-pointer rounded-sm text-sm font-medium text-primary outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60">
            Thêm {sentences.length} câu ví dụ
          </summary>
          <div className="mt-3 grid gap-4">
            {sentences.map((sentence) => (
              <ChineseSentence key={sentence.hanzi} sentence={sentence} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

export function WordsTab({ words, notes }: { words: Word[]; notes: Record<string, WordNote> }) {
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
          {notes[word.id] && <Notes word={word} note={notes[word.id]!} />}
        </li>
      ))}
    </ul>
  );
}
