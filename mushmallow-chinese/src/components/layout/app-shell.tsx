import Link from "next/link";

import { GridMark } from "@/components/chinese/grid-mark";
import { Controls } from "@/components/layout/controls";
import { BottomNav, SidebarNav } from "@/components/layout/nav";

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight">
      <GridMark char="汉" className="size-10" />
      {/* Too narrow for the name beside the controls on the smallest phones. */}
      <span className="leading-tight max-[379px]:sr-only">
        Mushmallow <span className="block">Chinese</span>
      </span>
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="lg:grid lg:grid-cols-[15rem_1fr]">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Bỏ qua điều hướng
      </a>
      <aside className="sticky top-0 hidden h-dvh flex-col gap-8 overflow-y-auto border-r bg-card px-4 py-5 lg:flex">
        <Logo />
        <SidebarNav />
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b bg-background px-4 lg:justify-end lg:px-8">
          <div className="lg:hidden max-sm:[&_a]:text-[0]">
            <Logo />
          </div>
          <Controls />
        </header>
        <main id="main" className="mx-auto max-w-5xl px-4 pt-8 pb-28 lg:px-8 lg:pb-16">
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
