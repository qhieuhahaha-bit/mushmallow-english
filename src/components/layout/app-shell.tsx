import { SpeechNotice } from "@/components/audio/speech-notice";
import { Highlighter } from "@/components/content/highlighter";
import { TooltipProvider } from "@/components/ui/tooltip";

import { AppSidebar } from "./app-sidebar";
import { MobileNav } from "./mobile-nav";
import { Topbar } from "./topbar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider>
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Bỏ qua điều hướng
      </a>
      <AppSidebar />
      <div className="min-h-dvh transition-[padding] duration-200 lg:pl-64 sidebar-collapsed:lg:pl-[4.75rem]">
        <Topbar />
        <main
          id="main"
          data-highlightable
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 outline-none sm:px-6 md:pb-12 lg:px-8"
        >
          {children}
        </main>
      </div>
      <Highlighter />
      <MobileNav />
      <SpeechNotice />
    </TooltipProvider>
  );
}
