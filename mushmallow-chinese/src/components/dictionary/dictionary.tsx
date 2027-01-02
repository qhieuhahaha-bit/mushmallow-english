"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { Check, Plus, Search } from "lucide-react";

import { WordCard } from "@/components/lesson/word-card";
import { Button } from "@/components/ui/button";
import { levelName } from "@/data/hsk-levels";
import { searchDictionary } from "@/lib/dictionary";
import { addExtraWords, useProgress } from "@/lib/progress";
import { unitHref } from "@/lib/routes";
import { useModule } from "@/lib/use-module";

const load = () => import("@/data/dictionary").then((module) => module.DICTIONARY);

const PAGE_SIZE = 20;
const SAMPLES = ["你好", "xuexi", "nǚ", "cảm ơn", "bạn bè", "đồng ý"];

export function Dictionary() {
  const entries = useModule(load);
  const progress = useProgress();
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const wanted = useDeferredValue(query.trim());
  const found = useMemo(() => (entries ? searchDictionary(entries, wanted) : []), [entries, wanted]);
  const change = (text: string) => {
    setQuery(text);
    setLimit(PAGE_SIZE);
  };

  return (
    <div className="grid gap-6">
      <label className="relative block max-w-xl">
        <span className="sr-only">Từ cần tra</span>
        <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          id="dictionary-search"
          type="search"
          value={query}
          onChange={(event) => change(event.target.value)}
          placeholder="Chữ Hán, pinyin hoặc tiếng Việt"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="h-14 w-full rounded-xl border bg-card pr-4 pl-12 text-lg outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60"
        />
      </label>
      {wanted === "" ? (
        <section className="max-w-prose">
          <p>
            Pinyin gõ có dấu hay không đều được, chữ ü gõ là v. Dán cả một câu chữ Hán thì app liệt kê các từ trong câu.
          </p>
          <div role="group" aria-label="Thử tra" className="mt-4 flex flex-wrap gap-2">
            {SAMPLES.map((sample) => (
              <Button key={sample} variant="outline" onClick={() => change(sample)}>
                {sample}
              </Button>
            ))}
          </div>
        </section>
      ) : (
        <>
          <p role="status" className="text-muted-foreground">
            {!entries
              ? "Đang tải từ điển…"
              : found.length === 0
                ? `Không có từ nào khớp với “${wanted}”. Thử gõ ngắn hơn hoặc tra bằng cách khác.`
                : `${found.length.toLocaleString("vi-VN")} từ`}
          </p>
          <ul className="grid gap-3 lg:grid-cols-2">
            {found.slice(0, limit).map(({ word, unit, isExtra }) => (
              <WordCard key={word.id} word={word}>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t pt-3">
                  <Link
                    href={unitHref(unit)}
                    className="min-w-0 rounded-sm text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/60"
                  >
                    {levelName(unit.level)}, bài {unit.order}: {unit.title}
                    {isExtra && " (từ mở rộng)"}
                  </Link>
                  {progress?.cards[word.id] ? (
                    <p className="flex h-9 items-center gap-1.5 text-sm font-medium text-primary">
                      <Check className="size-4" aria-hidden /> Đã có trong ôn tập
                    </p>
                  ) : (
                    <Button size="sm" variant="outline" disabled={!progress} onClick={() => addExtraWords([word.id])}>
                      <Plus /> Thêm vào ôn tập
                    </Button>
                  )}
                </div>
              </WordCard>
            ))}
          </ul>
          {found.length > limit && (
            <Button
              size="lg"
              variant="outline"
              className="justify-self-center"
              onClick={() => setLimit(limit + PAGE_SIZE)}
            >
              Xem thêm
            </Button>
          )}
        </>
      )}
    </div>
  );
}
