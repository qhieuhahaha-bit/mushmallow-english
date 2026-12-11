import Link from "next/link";
import { Suspense } from "react";

import { UserMenu } from "@/components/auth/user-menu";
import { Highlighter } from "@/components/content/highlighter";

import { CommandSearch } from "./command-search";
import { LogoMark } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { ThemeToggle } from "./theme-toggle";

export function Topbar() {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur sm:gap-3 lg:px-8">
      <MobileMenu />
      <Link href="/dashboard" className="lg:hidden" aria-label="Mushmallow English, về trang tổng quan">
        <LogoMark className="size-8" />
      </Link>
      <div className="flex flex-1 justify-end sm:justify-start">
        <CommandSearch />
      </div>
      <Highlighter />
      <ThemeToggle />
      <Suspense fallback={<span className="size-9 rounded-full bg-muted" aria-hidden />}>
        <UserMenu />
      </Suspense>
    </header>
  );
}
