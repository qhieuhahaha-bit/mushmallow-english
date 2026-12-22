"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface BankItem {
  slug: string;
  title: string;
  part: 1 | 2 | 3;
  level: string;
  levelTitle: string;
  preview: string;
  types: string[];
}

/** The practice questions by part and level. */
export function PromptBank({ items, levels }: { items: BankItem[]; levels: { slug: string; title: string }[] }) {
  const [part, setPart] = useState<1 | 2 | 3>(1);
  const [level, setLevel] = useState("");
  const shown = items.filter((i) => i.part === part && (!level || i.level === level));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1" role="group" aria-label="Chọn Part">
          {([1, 2, 3] as const).map((n) => (
            <Button key={n} size="sm" variant={part === n ? "default" : "outline"} aria-pressed={part === n} onClick={() => setPart(n)}>
              Part {n}
            </Button>
          ))}
        </div>
        <select aria-label="Cấp độ" className="h-9 rounded-md border bg-card px-3 text-sm" value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="">Mọi cấp độ</option>
          {levels.map((l) => (
            <option key={l.slug} value={l.slug}>
              {l.title}
            </option>
          ))}
        </select>
        <p role="status" className="text-sm text-muted-foreground">
          {shown.length} chủ đề
        </p>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {shown.map((i) => (
          <li key={i.slug}>
            <Link
              href={`/ielts/${i.level}/speaking/${i.slug}`}
              className="group flex h-full items-start justify-between gap-3 rounded-xl border bg-card p-4 transition-shadow outline-none hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="min-w-0 space-y-1">
                <span lang="en" className="block font-semibold">
                  {i.title}
                </span>
                <span lang="en" className="block text-sm text-muted-foreground">
                  {i.preview}
                </span>
                <span className="flex flex-wrap gap-1 pt-1">
                  <Badge variant="muted">{i.levelTitle}</Badge>
                  {i.types.map((t) => (
                    <Badge key={t} variant="lavender">
                      {t}
                    </Badge>
                  ))}
                </span>
              </span>
              <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
