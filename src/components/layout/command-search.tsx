"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpenText, GraduationCap, Palette, Search } from "lucide-react";

import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { ALL_NAV_ITEMS, GRADES, IELTS_LEVELS } from "@/lib/navigation";
import { matchesSearch } from "@/lib/search";
import { cn } from "@/lib/utils";

interface Entry {
  id: string;
  label: string;
  hint?: string;
  href: string;
  keywords: string[];
  icon: typeof Search;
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
  const router = useRouter();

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
    router.push(href);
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
            <CommandInput placeholder="Gõ tiếng Anh hoặc tiếng Việt, có dấu hoặc không dấu…" />
            <CommandList>
              <CommandEmpty>Không tìm thấy kết quả phù hợp.</CommandEmpty>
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
            <p className="border-t px-3 py-2 text-xs text-muted-foreground">
              Hiện tại tìm theo trang và mục học. Tìm bài học, từ vựng và câu hỏi sẽ có khi nội dung được nạp (Phase
              2–3).
            </p>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}
