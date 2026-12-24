"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

import { ExtraWords } from "@/components/lesson/extra-words";
import { GrammarTab } from "@/components/lesson/grammar-tab";
import { PracticeTab } from "@/components/lesson/practice-tab";
import { WordsTab } from "@/components/lesson/words-tab";
import { WritingTab } from "@/components/lesson/writing-tab";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { finishTab, finishWords, LESSON_TABS, openTab, rememberPath, useProgress } from "@/lib/progress";
import { unitHref } from "@/lib/routes";
import type { Unit, UnitOutline, WordNote } from "@/types/content";
import type { LessonTab } from "@/types/progress";

const TAB_LABELS: Record<LessonTab, string> = {
  words: "Từ vựng",
  writing: "Tập viết",
  grammar: "Ngữ pháp",
  practice: "Bài tập",
};

const isLessonTab = (value: string): value is LessonTab => value in TAB_LABELS;

export function Lesson({
  unit,
  notes,
  next,
}: {
  unit: Unit;
  notes: Record<string, WordNote>;
  next: UnitOutline | null;
}) {
  const progress = useProgress();
  const saved = progress?.units[unit.id];
  const [chosen, setChosen] = useState<LessonTab | null>(null);
  const tab = chosen ?? saved?.lastTab ?? "words";
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => rememberPath(unitHref(unit)), [unit]);

  const isDone = (t: LessonTab) => saved?.completedTabs.includes(t) ?? false;
  const following = LESSON_TABS[LESSON_TABS.indexOf(tab) + 1];

  function select(value: LessonTab) {
    setChosen(value);
    openTab(unit.id, value);
  }

  function finish() {
    if (tab === "words") {
      finishWords(
        unit.id,
        unit.words.map((word) => word.id),
      );
    } else finishTab(unit.id, tab);
    if (following) select(following);
    top.current?.scrollIntoView();
  }

  return (
    <div ref={top} className="scroll-mt-20">
      <Tabs value={tab} onValueChange={(value) => isLessonTab(value) && select(value)} className="gap-6">
        <TabsList className="h-12 w-full sm:w-fit">
          {LESSON_TABS.map((value) => (
            <TabsTrigger key={value} value={value} className="gap-1 px-2 sm:px-5">
              {TAB_LABELS[value]}
              {isDone(value) && <Check className="size-3.5 text-primary" aria-label="đã xong" />}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="words">
          <WordsTab words={unit.words} notes={notes} />
          <ExtraWords words={unit.extra} />
        </TabsContent>
        <TabsContent value="writing">
          <WritingTab words={unit.words} />
        </TabsContent>
        <TabsContent value="grammar">
          <GrammarTab points={unit.grammar} />
        </TabsContent>
        <TabsContent value="practice">
          <PracticeTab unit={unit} />
        </TabsContent>
      </Tabs>
      <footer className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-3 border-t pt-6">
        {following ? (
          <>
            <Button size="lg" disabled={progress === null} onClick={finish}>
              {isDone(tab) ? "Sang phần" : "Xong, sang phần"} {TAB_LABELS[following]} <ArrowRight />
            </Button>
            {tab === "words" && (
              <p className="text-sm text-muted-foreground">
                {isDone("words")
                  ? "Các từ này đã có trong danh sách ôn tập."
                  : `Bấm xong sẽ thêm ${unit.words.length} từ HSK vào danh sách ôn tập.`}
              </p>
            )}
          </>
        ) : (
          <Button
            asChild
            size="lg"
            className="h-auto min-h-12 max-w-full shrink py-2 whitespace-normal"
            variant={isDone("practice") ? "default" : "outline"}
          >
            <Link href={next ? unitHref(next) : "/hsk"}>
              {next ? `Bài tiếp: ${next.title}` : "Về danh sách HSK"} <ArrowRight />
            </Link>
          </Button>
        )}
      </footer>
    </div>
  );
}
