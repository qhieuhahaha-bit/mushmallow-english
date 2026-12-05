"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { MOBILE_NAV } from "@/lib/navigation";
import { cn } from "@/lib/utils";

import { isActivePath } from "./nav-links";

/** Bottom tab bar on phones. */
export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Điều hướng nhanh"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5">
        {MOBILE_NAV.map(({ title, href, icon: Icon }) => {
          const active = isActivePath(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-0.5 py-2 text-[0.7rem] font-medium",
                  active ? "text-foreground" : "text-muted-foreground",
                )}
              >
                <span className={cn("flex h-7 w-12 items-center justify-center rounded-full", active && "bg-blush")}>
                  <Icon className={cn("size-5", active && "text-[#2f2a26]")} aria-hidden />
                </span>
                {title}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
