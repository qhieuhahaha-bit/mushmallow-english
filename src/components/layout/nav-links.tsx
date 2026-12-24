"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { TONE_CLASSES } from "@/components/tone";
import { NAV_GROUPS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** The grouped navigation list, shared by the desktop sidebar and the mobile menu. */
export function NavLinks({ onNavigate, collapsible = false }: { onNavigate?: () => void; collapsible?: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Điều hướng chính" className="space-y-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.title} className="space-y-1">
          <p
            className={cn(
              "px-3 text-[0.7rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase",
              collapsible && "sidebar-collapsed:sr-only",
            )}
          >
            {group.title}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActivePath(pathname, item.href);
              const tone = TONE_CLASSES[item.tone];
              const Icon = item.icon;
              const Anchor = item.external ? "a" : Link;
              return (
                <li key={item.href}>
                  <Anchor
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    title={collapsible ? item.title : undefined}
                    className={cn(
                      "group flex items-center gap-3 rounded-lg px-3 py-2 text-[0.95rem] transition-colors",
                      "outline-none hover:bg-sidebar-accent focus-visible:ring-[3px] focus-visible:ring-ring/50",
                      active && "bg-sidebar-accent font-semibold",
                      collapsible && "sidebar-collapsed:justify-center sidebar-collapsed:px-0",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                        active ? cn(tone.fill, "text-[#2f2a26]") : cn(tone.soft, tone.ink),
                      )}
                    >
                      <Icon className="size-[1.1rem]" aria-hidden />
                    </span>
                    <span className={cn("truncate", collapsible && "sidebar-collapsed:sr-only")}>{item.title}</span>
                  </Anchor>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
