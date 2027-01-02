"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookHeart,
  BookMarked,
  BookOpen,
  Gamepad2,
  House,
  Layers,
  Search,
  SpellCheck2,
  Timer,
  type LucideIcon,
} from "lucide-react";

import { HSK_LEVELS, levelName } from "@/data/hsk-levels";
import { cn } from "@/lib/utils";

const NAV: { href: string; label: string; icon: LucideIcon; wideOnly?: boolean }[] = [
  { href: "/", label: "Tổng quan", icon: House },
  { href: "/nhap-mon", label: "Nhập môn", icon: SpellCheck2 },
  { href: "/hsk", label: "HSK 1–9", icon: BookOpen },
  // Six entries fill the bottom bar on phones; there the wide-only ones are reached from the home page.
  { href: "/truyen", label: "Truyện", icon: BookHeart, wideOnly: true },
  { href: "/cam-nang", label: "Cẩm nang", icon: BookMarked, wideOnly: true },
  { href: "/tra-tu", label: "Tra từ", icon: Search, wideOnly: true },
  { href: "/on-tap", label: "Ôn tập", icon: Layers },
  { href: "/tro-choi", label: "Trò chơi", icon: Gamepad2 },
  { href: "/thi-thu", label: "Thi thử", icon: Timer },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Điều hướng chính" className="flex flex-col gap-1">
      {NAV.map(({ href, label, icon: Icon }) => (
        <div key={href}>
          <Link
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className={cn(
              "flex h-11 items-center gap-3 rounded-lg px-3 font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
              isActive(pathname, href) && "bg-accent text-accent-foreground",
            )}
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </Link>
          {href === "/hsk" && (
            <div className="mt-1 ml-5 grid gap-0.5 border-l pl-3">
              {HSK_LEVELS.map((level) => {
                const active = isActive(pathname, `/hsk/${level}`);
                return (
                  <Link
                    key={level}
                    href={`/hsk/${level}`}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground",
                      active && "font-semibold text-primary",
                    )}
                  >
                    {levelName(level)}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </nav>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {NAV.filter((item) => !item.wideOnly).map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-16 flex-auto flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium whitespace-nowrap text-muted-foreground sm:text-xs",
              active && "text-primary",
            )}
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
