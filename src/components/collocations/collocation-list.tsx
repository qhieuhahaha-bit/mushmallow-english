"use client";

import { useSearchParams } from "next/navigation";
import { useDeferredValue, useState } from "react";
import { Search } from "lucide-react";

import { MistakeBox } from "@/components/content/mistake-box";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SaveWordButton } from "@/components/vocab/save-word-button";
import { SpeakButton } from "@/components/vocab/speak-button";
import type { CollocationCard } from "@/lib/content/collocation-patterns";
import { normalizeForSearch } from "@/lib/utils";

const PAGE = 24;
const select = "h-9 max-w-full rounded-md border bg-card px-3 text-sm";

export function CollocationList({ items, levels }: { items: CollocationCard[]; levels: { slug: string; title: string }[] }) {
  const [query, setQuery] = useState(useSearchParams().get("q") ?? "");
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState("");
  const [count, setCount] = useState(PAGE);
  const q = normalizeForSearch(useDeferredValue(query).trim());
  const shown = items.filter(
    (i) => (!topic || i.topic === topic) && (!level || i.level === level) && (!q || normalizeForSearch(`${i.text} ${i.meaningVi}`).includes(q)),
  );
  const topics = [...new Set(items.map((i) => i.topic))].sort((a, b) => a.localeCompare(b, "vi"));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCount(PAGE);
            }}
            placeholder="Tìm trong nhóm này"
            aria-label="Tìm trong nhóm này"
            className="bg-card pl-9"
          />
        </div>
        <select aria-label="Chủ đề" className={select} value={topic} onChange={(e) => setTopic(e.target.value)}>
          <option value="">Mọi chủ đề</option>
          {topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select aria-label="Cấp độ" className={select} value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="">Mọi cấp độ</option>
          {levels.map((l) => (
            <option key={l.slug} value={l.slug}>
              {l.title}
            </option>
          ))}
        </select>
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {shown.length} cụm
      </p>
      {shown.length === 0 && <p className="rounded-xl border bg-card p-6">Không có cụm nào khớp. Hãy bỏ bớt bộ lọc.</p>}
      <ul className="grid gap-4 lg:grid-cols-2">
        {shown.slice(0, count).map((i) => (
          <li key={i.text} className="flex flex-col gap-3 rounded-xl border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 lang="en" className="text-xl font-semibold">
                  {i.text}
                </h2>
                <p className="flex flex-wrap items-center gap-1 text-muted-foreground">
                  {i.ipa && <span className="ipa">{i.ipa}</span>}
                  <SpeakButton text={i.text} />
                  {i.cefr && <Badge variant="muted">{i.cefr}</Badge>}
                </p>
              </div>
              <SaveWordButton word={{ program: "ielts", type: "collocation", headword: i.text, pos: i.pos }} />
            </div>
            <div>
              <p className="font-medium">{i.meaningVi}</p>
              {i.definitionEn && (
                <p lang="en" className="text-muted-foreground">
                  {i.definitionEn}
                </p>
              )}
            </div>
            <div className="border-l-2 border-sage pl-3">
              <p lang="en" className="font-medium">
                {i.example.en}
              </p>
              <p className="text-muted-foreground">{i.example.vi}</p>
            </div>
            {i.usageVi && (
              <p>
                <span className="font-semibold">Khi nào dùng: </span>
                {i.usageVi}
              </p>
            )}
            {i.alternatives.length > 0 && (
              <div>
                <p className="font-semibold">Cách nói khác</p>
                <ul>
                  {i.alternatives.map((a) => (
                    <li key={a.text}>
                      <span lang="en" className="font-medium">
                        {a.text}
                      </span>
                      {a.note && <span className="text-muted-foreground">: {a.note}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {i.mistakes.map((m) => (
              <MistakeBox key={m.wrong} {...m} />
            ))}
            <p className="mt-auto text-xs text-muted-foreground">
              {i.topic}
              {!i.reviewed && " · bản nháp AI, chờ duyệt"}
            </p>
          </li>
        ))}
      </ul>
      {shown.length > count && (
        <Button variant="outline" onClick={() => setCount((c) => c + PAGE)}>
          Xem thêm {Math.min(PAGE, shown.length - count)} cụm
        </Button>
      )}
    </div>
  );
}
