"use client";

import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { splitCloze } from "@/lib/exam";
import { MAX_PLAYS } from "@/lib/exam-run";
import { useSettings } from "@/lib/settings";
import { speak, stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/utils";
import type { ExamQuestion as Question } from "@/types/exam";

/** Questions are asked in Vietnamese at HSK 1–2 and in Chinese from HSK 3. */
export const textLang = (text: string) => (/\p{Script=Han}/u.test(text) ? "zh-CN" : undefined);

function Listening({ text, plays, onPlay }: { text: string; plays: number; onPlay: () => void }) {
  const [playing, setPlaying] = useState(false);
  const left = Math.max(0, MAX_PLAYS - plays);
  useEffect(() => stopSpeaking, []);

  return (
    <div className="flex items-center gap-4">
      <Button
        size="icon"
        className="size-16 rounded-full [&_svg]:size-7"
        aria-label="Nghe câu hỏi"
        disabled={playing || left === 0}
        onClick={() => {
          onPlay();
          setPlaying(true);
          speak(text, 1, () => setPlaying(false));
        }}
      >
        <Volume2 />
      </Button>
      <p className="text-muted-foreground">
        {playing ? "Đang phát…" : left === 0 ? "Đã hết lượt nghe" : `Còn ${left} lượt nghe`}
      </p>
    </div>
  );
}

export function ExamQuestion({
  question,
  pinyin,
  chosen,
  plays,
  onPlay,
  onChoose,
}: {
  question: Question;
  /** Beginners get pinyin under reading texts, as on HSK 1–2 papers. */
  pinyin: boolean;
  chosen: number | undefined;
  plays: number;
  onPlay: () => void;
  onChoose: (option: number) => void;
}) {
  const { showPinyin } = useSettings();
  const title = question.type === "cloze" ? "Chọn từ điền vào chỗ trống" : question.question;

  return (
    <div>
      {question.type === "listening" ? (
        <Listening text={question.sentence.hanzi} plays={plays} onPlay={onPlay} />
      ) : question.type === "reading" ? (
        <div>
          <p lang="zh-CN" className="text-xl leading-relaxed">
            {question.sentence.hanzi}
          </p>
          {pinyin && showPinyin && (
            <p lang="zh-Latn-pinyin" className="mt-1 text-primary">
              {question.sentence.pinyin}
            </p>
          )}
        </div>
      ) : (
        <p lang="zh-CN" className="text-xl leading-relaxed">
          {splitCloze(question)[0]}
          <span className="mx-1 inline-block w-16 border-b-2 border-primary">
            <span lang="vi" className="sr-only">
              chỗ trống
            </span>
          </span>
          {splitCloze(question)[1]}
        </p>
      )}
      <fieldset className="mt-6">
        <legend lang={textLang(title)} className="mb-3 text-lg font-semibold">
          {title}
        </legend>
        <div className="grid gap-2">
          {question.options.map((option, i) => (
            <label
              key={option}
              className={cn(
                "flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border px-4 py-2 transition-colors hover:border-primary has-focus-visible:ring-[3px] has-focus-visible:ring-ring/60",
                chosen === i && "border-primary bg-accent text-accent-foreground",
              )}
            >
              <input
                type="radio"
                name={question.id}
                checked={chosen === i}
                onChange={() => onChoose(i)}
                className="size-4 shrink-0 accent-primary outline-none"
              />
              <span lang="zh-CN" className="text-lg">
                {option}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
