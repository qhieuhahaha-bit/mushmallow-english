"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpenText, GraduationCap, Library, Loader2, Palette, PenLine, Search, Shapes, Tag } from "lucide-react";

import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { ALL_NAV_ITEMS, GRADES, IELTS_LEVELS } from "@/lib/navigation";
import { matchesSearch } from "@/lib/search";
import type { SearchHit } from "@/lib/search-engine";
import { cn } from "@/lib/utils";

interface Entry {
  id: string;
  label: string;
  hint?: string;
  href: string;
  keywords: string[];
  icon: typeof Search;
}

const HIT_ICON: Record<SearchHit["kind"], typeof Search> = {
  word: Library,
  lesson: Shapes,
  topic: Tag,
  practice: BookOpenText,
  prompt: PenLine,
};

const HIT_GROUPS: { kind: SearchHit["kind"]; heading: string }[] = [
  { kind: "word", heading: "Từ vựng" },
  { kind: "topic", heading: "Chủ đề" },
  { kind: "lesson", heading: "Bài học" },
  { kind: "practice", heading: "Bài đọc, bài nghe, bài tập" },
  { kind: "prompt", heading: "Đề Writing và Speaking" },
];

/** Lessons and words from the database, fetched while the learner types. */
function useContentSearch(query: string) {
  const [state, setState] = useState<{ query: string; hits: SearchHit[]; failed: boolean }>({
    query: "",
    hits: [],
    failed: false,
  });
  const q = query.trim();
  useEffect(() => {
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        const body = (await res.json()) as { hits: SearchHit[] };
        setState({ query: q, hits: res.ok ? body.hits : [], failed: !res.ok });
      } catch (error) {
        if ((error as Error).name !== "AbortError") setState({ query: q, hits: [], failed: true });
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q]);
  const current = q.length >= 2 && state.query === q;
  return { hits: current ? state.hits : [], failed: current && state.failed, loading: q.length >= 2 && !current };
}

const ENTRIES: { heading: string; items: Entry[] }[] = [
  {
    heading: "Trang",
    items: [
      ...ALL_NAV_ITEMS.map((i) => ({
        id: i.href,
        label: i.title,
        href: i.href,
        keywords: i.keywords ?? [],
        icon: i.icon,
      })),
      {
        id: "/design",
        label: "Hệ thống thiết kế",
        href: "/design",
        keywords: ["design system", "màu sắc", "component"],
        icon: Palette,
      },
    ],
  },
  {
    heading: "English Foundation",
    items: GRADES.map((g) => ({
      id: `/foundation/${g}`,
      label: `Lớp ${g}`,
      hint: g <= 9 ? "THCS" : "THPT",
      href: `/foundation/${g}`,
      keywords: [`grade ${g}`, `khối ${g}`],
      icon: BookOpenText,
    })),
  },
  {
    heading: "IELTS Academy",
    items: IELTS_LEVELS.map((l) => ({
      id: `/ielts/${l.slug}`,
      label: `IELTS ${l.title}`,
      hint: `Band ${l.bandRange}`,
      href: `/ielts/${l.slug}`,
      keywords: ["ielts", "cấp độ", l.bandRange],
      icon: GraduationCap,
    })),
  },
];

export function CommandSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const content = useContentSearch(query);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    if (ALL_NAV_ITEMS.some((item) => item.external && item.href === href)) window.location.assign(href);
    else router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "flex h-10 items-center gap-2 rounded-lg border bg-card px-3 text-sm text-muted-foreground transition-colors hover:bg-accent",
          "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
          "w-10 justify-center sm:w-full sm:max-w-md sm:justify-start",
        )}
        aria-label="Tìm kiếm (Ctrl K)"
      >
        <Search className="size-4 shrink-0" aria-hidden />
        <span className="hidden truncate sm:inline">Tìm bài học, lớp, kỹ năng…</span>
        <span className="ml-auto hidden items-center gap-1 sm:flex">
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="overflow-hidden p-0" showCloseButton={false}>
          <DialogTitle className="sr-only">Tìm kiếm</DialogTitle>
          <DialogDescription className="sr-only">
            Tìm bằng tiếng Anh hoặc tiếng Việt, có dấu hoặc không dấu
          </DialogDescription>
          <Command
            filter={(value, search, keywords) =>
              matchesSearch([value, ...(keywords ?? [])].join(" "), search) ? 1 : 0
            }
          >
            <CommandInput
              value={query}
              onValueChange={setQuery}
              placeholder="Gõ tiếng Anh hoặc tiếng Việt, có dấu hoặc không dấu…"
            />
            <CommandList>
              <CommandEmpty>{content.loading ? "Đang tìm…" : "Không tìm thấy kết quả phù hợp."}</CommandEmpty>
              {HIT_GROUPS.map((group) => {
                const hits = content.hits.filter((h) => h.kind === group.kind);
                if (!hits.length) return null;
                return (
                  <CommandGroup key={group.kind} heading={group.heading}>
                    {hits.map((hit) => {
                      const Icon = HIT_ICON[hit.kind];
                      return (
                        <CommandItem
                          key={hit.id}
                          value={hit.id}
                          // Already matched on the server (meaning, content, related words), so always keep it.
                          keywords={[query]}
                          onSelect={() => go(hit.href)}
                        >
                          <Icon aria-hidden />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate">
                              <span lang="en" className="font-medium">
                                {hit.title}
                              </span>
                              {hit.subtitle && <span className="text-muted-foreground"> · {hit.subtitle}</span>}
                            </span>
                            {hit.note && <span className="block truncate text-xs text-muted-foreground">{hit.note}</span>}
                          </span>
                          <span className="ml-auto hidden shrink-0 text-xs text-muted-foreground sm:inline">
                            {hit.hint}
                          </span>
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                );
              })}
              {ENTRIES.map((group) => (
                <CommandGroup key={group.heading} heading={group.heading}>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <CommandItem
                        key={item.id}
                        value={item.label}
                        keywords={item.keywords}
                        onSelect={() => go(item.href)}
                      >
                        <Icon aria-hidden />
                        <span>{item.label}</span>
                        {item.hint && <span className="ml-auto text-xs text-muted-foreground">{item.hint}</span>}
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              ))}
            </CommandList>
            <p className="flex items-center gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
              {content.loading && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
              {content.failed
                ? "Không kết nối được máy chủ tìm kiếm; đang chỉ tìm theo tên trang."
                : "Tìm từ vựng, nội dung bài học, bài đọc và đề bài (tiếng Anh hoặc tiếng Việt)."}
            </p>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}
