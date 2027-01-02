"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Languages } from "lucide-react";

import { GridMark } from "@/components/chinese/grid-mark";
import { ListenButton } from "@/components/chinese/listen-button";
import { SpeakButton } from "@/components/chinese/speak-button";
import { StoryQuiz } from "@/components/story/story-quiz";
import { Button } from "@/components/ui/button";
import { levelName } from "@/data/hsk-levels";
import { recordStory, useProgress } from "@/lib/progress";
import { chapterHref, unitHref } from "@/lib/routes";
import { useSettings } from "@/lib/settings";
import { toChunks } from "@/lib/story-chunks";
import { cn } from "@/lib/utils";
import type { StoryChapter, StoryLine, StoryOutline, StoryWord } from "@/types/story";

const plain = (line: StoryLine) =>
  line.tokens.map((token) => (typeof token === "string" ? token : token.hanzi)).join("");

function Word({ word, isOpen, onOpen }: { word: StoryWord; isOpen: boolean; onOpen: () => void }) {
  const { showPinyin } = useSettings();
  return (
    <button
      type="button"
      aria-expanded={isOpen}
      onClick={onOpen}
      className={cn(
        "rounded-md px-1 pb-0.5 text-center transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/60",
        isOpen && "bg-accent",
      )}
    >
      {showPinyin && (
        <span lang="zh-Latn-pinyin" className="block text-xs leading-4 text-primary">
          {word.pinyin}
        </span>
      )}
      <span
        lang="zh-CN"
        className={cn(
          "text-2xl leading-8 font-medium",
          word.isAhead && "underline decoration-muted-foreground decoration-dotted decoration-2 underline-offset-4",
        )}
      >
        {word.hanzi}
      </span>
    </button>
  );
}

function Line({
  line,
  open,
  onOpen,
  showVi,
}: {
  line: StoryLine;
  /** Index of the word being explained. */
  open: number | null;
  onOpen: (index: number | null) => void;
  showVi: boolean;
}) {
  const word = open === null ? undefined : line.tokens[open];
  return (
    <li className="grid grid-cols-[2.5rem_1fr] gap-x-3 sm:grid-cols-[3rem_1fr] sm:gap-x-4">
      <div>{line.speaker && <GridMark char={line.speaker.mark} className="size-10 sm:size-12" />}</div>
      <div className="min-w-0">
        {line.speaker && <p className="text-sm text-muted-foreground">{line.speaker.name}</p>}
        <div className="-ml-1 flex flex-wrap items-end gap-y-1">
          {toChunks(line.tokens).map((chunk) => (
            <span key={chunk[0]?.i} className="inline-flex items-end">
              {chunk.map(({ token, i }) =>
                typeof token === "string" ? (
                  <span key={i} lang="zh-CN" className="pb-0.5 text-2xl leading-8">
                    {token}
                  </span>
                ) : (
                  <Word key={i} word={token} isOpen={open === i} onOpen={() => onOpen(open === i ? null : i)} />
                ),
              )}
            </span>
          ))}
          <SpeakButton
            text={plain(line)}
            label={`Nghe câu: ${plain(line)}`}
            className="ml-1 size-8 bg-transparent text-primary"
          />
        </div>
        <div role="status">
          {word !== undefined && typeof word !== "string" && (
            <div className="mt-2 flex w-fit max-w-full items-center gap-3 rounded-lg bg-accent px-3 py-2 text-accent-foreground">
              <SpeakButton text={word.hanzi} className="bg-card" />
              <p>
                <span lang="zh-CN" className="text-xl font-medium">
                  {word.hanzi}
                </span>{" "}
                <span lang="zh-Latn-pinyin">{word.pinyin}</span>
                <span className="block text-sm">{word.meaning}</span>
              </p>
            </div>
          )}
        </div>
        {showVi && <p className="mt-1 text-muted-foreground">{line.vi}</p>}
      </div>
    </li>
  );
}

export function StoryReader({ chapter, next }: { chapter: StoryChapter; next: StoryOutline | null }) {
  const progress = useProgress();
  const [showVi, setShowVi] = useState(false);
  const [open, setOpen] = useState<{ line: number; word: number } | null>(null);
  const isRead = progress?.stories.includes(chapter.id) ?? false;

  return (
    <>
      <div className="mt-6 mb-8 flex flex-wrap items-center gap-3 border-b pb-6">
        <ListenButton
          lines={chapter.lines.map((line) => ({ text: plain(line), speaker: line.speaker?.name }))}
          label="Nghe cả chương"
        />
        <Button variant="outline" aria-pressed={showVi} onClick={() => setShowVi(!showVi)}>
          <Languages /> {showVi ? "Ẩn bản dịch" : "Hiện bản dịch"}
        </Button>
        <p className="w-full text-sm text-muted-foreground">
          Chạm vào một từ để xem nghĩa. Từ có gạch chấm là từ bạn chưa gặp trong các bài tới đây.
        </p>
      </div>
      <ol className="grid gap-6">
        {chapter.lines.map((line, i) => (
          <Line
            key={i}
            line={line}
            showVi={showVi}
            open={open?.line === i ? open.word : null}
            onOpen={(word) => setOpen(word === null ? null : { line: i, word })}
          />
        ))}
      </ol>
      <StoryQuiz questions={chapter.questions} />
      <footer className="mt-10 flex flex-wrap items-center gap-3 border-t pt-6">
        <Button
          asChild
          size="lg"
          className="h-auto min-h-12 max-w-full shrink py-2 whitespace-normal"
          onClick={() => recordStory(chapter.id)}
        >
          <Link href={next ? chapterHref(next) : "/truyen"}>
            {!isRead && "Đọc xong. "}
            {next ? `Chương ${next.number}: ${next.titleVi}` : "Về danh sách chương"} <ArrowRight />
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href={unitHref(chapter.lesson)}>
            Học bài {chapter.lesson.order}, {levelName(chapter.lesson.level)}
          </Link>
        </Button>
      </footer>
    </>
  );
}
