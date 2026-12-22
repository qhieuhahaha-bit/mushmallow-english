"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { normalizeForSearch } from "@/lib/utils";

/** Finds a phrase anywhere in the library, in English or Vietnamese. */
export function CollocationSearch({ items }: { items: { text: string; meaningVi: string; slug: string }[] }) {
  const [query, setQuery] = useState("");
  const q = normalizeForSearch(useDeferredValue(query).trim());
  const found = q.length < 2 ? [] : items.filter((i) => normalizeForSearch(`${i.text} ${i.meaningVi}`).includes(q));
  return (
    <div className="space-y-3">
      <div className="relative max-w-xl">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          type="search"
          placeholder="Tìm collocation, ví dụ: decision hoặc quyết định"
          aria-label="Tìm trong thư viện collocation"
          className="h-11 bg-card pl-9"
        />
      </div>
      {q.length >= 2 && (
        <div className="rounded-xl border bg-card p-4">
          <p role="status" className="text-sm text-muted-foreground">
            {found.length ? `${found.length} kết quả${found.length > 20 ? ", hiện 20 cụm đầu" : ""}` : "Không tìm thấy cụm nào. Thử một từ khoá ngắn hơn."}
          </p>
          <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">
            {found.slice(0, 20).map((i) => (
              <li key={i.text}>
                <Link href={`/collocations/${i.slug}?q=${encodeURIComponent(i.text)}`} className="block rounded-md py-1.5 hover:underline">
                  <span lang="en" className="font-medium">
                    {i.text}
                  </span>
                  <span className="text-muted-foreground">: {i.meaningVi}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
