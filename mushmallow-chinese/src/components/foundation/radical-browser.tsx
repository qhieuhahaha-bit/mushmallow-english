"use client";

import { useState } from "react";
import { Search } from "lucide-react";

import { SampleChip } from "@/components/chinese/sample-chip";
import { SpeakButton } from "@/components/chinese/speak-button";
import { normalizeForSearch } from "@/lib/utils";
import type { Radical, RadicalGroup } from "@/types/content";

function matches(radical: Radical, query: string) {
  const text = [
    radical.hanzi,
    radical.variant ?? "",
    radical.pinyin,
    `bộ ${radical.name}`,
    radical.meaning,
    ...radical.examples.map((e) => e.hanzi),
  ].join(" ");
  return normalizeForSearch(text).includes(normalizeForSearch(query));
}

export function RadicalBrowser({ groups }: { groups: RadicalGroup[] }) {
  const [query, setQuery] = useState("");
  const shown = groups
    .map((group) => ({ ...group, radicals: group.radicals.filter((r) => matches(r, query)) }))
    .filter((group) => group.radicals.length > 0);

  return (
    <div className="grid gap-8">
      <label className="relative block max-w-md">
        <span className="sr-only">Tìm bộ thủ</span>
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          id="radical-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Tìm theo tên, nghĩa hoặc chữ"
          className="h-11 w-full rounded-lg border bg-card pr-3 pl-9 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60"
        />
      </label>
      {shown.length === 0 && <p role="status">Không có bộ nào khớp. Thử gõ nghĩa tiếng Việt, ví dụ “nước”.</p>}
      {shown.map((group) => (
        <section key={group.title}>
          <h2 className="mb-3 text-lg font-semibold">{group.title}</h2>
          <ul className="grid gap-3 lg:grid-cols-2">
            {group.radicals.map((radical) => (
              <li key={radical.hanzi} className="rounded-xl border bg-card p-4">
                <div className="mb-4 flex items-center gap-4">
                  <p lang="zh-CN" className="flex shrink-0 items-baseline gap-2 text-5xl">
                    {radical.hanzi}
                    {radical.variant && <span className="text-3xl text-seal">{radical.variant}</span>}
                  </p>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold">
                      Bộ {radical.name}{" "}
                      <span lang="zh-Latn-pinyin" className="font-medium text-primary">
                        {radical.pinyin}
                      </span>
                    </h3>
                    <p className="text-muted-foreground">{radical.meaning}</p>
                  </div>
                  {!radical.componentOnly && <SpeakButton text={radical.hanzi} />}
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {radical.examples.map((sample) => (
                    <SampleChip
                      key={sample.hanzi}
                      sample={sample}
                      className="border-transparent bg-muted sm:[&>svg]:hidden"
                    />
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
