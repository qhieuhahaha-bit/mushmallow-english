"use client";

import Link from "next/link";
import { PanelLeftClose, PanelLeftOpen, Palette } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SIDEBAR_KEY } from "@/lib/theme";

import { Logo, LogoMark } from "./logo";
import { NavLinks } from "./nav-links";

function toggleSidebar() {
  const root = document.documentElement;
  const collapsed = root.getAttribute("data-sidebar") === "collapsed";
  if (collapsed) root.removeAttribute("data-sidebar");
  else root.setAttribute("data-sidebar", "collapsed");
  try {
    localStorage.setItem(SIDEBAR_KEY, collapsed ? "expanded" : "collapsed");
  } catch {
    /* ignore */
  }
}

/** Desktop sidebar (lg and up). Collapses to icons; the state survives reloads. */
export function AppSidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex sidebar-collapsed:w-[4.75rem]">
      <div className="flex h-16 items-center px-4 sidebar-collapsed:justify-center">
        <Link
          href="/dashboard"
          aria-label="Mushmallow English, về trang tổng quan"
          className="rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <Logo className="sidebar-collapsed:hidden" />
          <LogoMark className="hidden sidebar-collapsed:block" />
        </Link>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-3">
        <NavLinks collapsible />
      </div>
      <div className="space-y-1 border-t border-sidebar-border p-3">
        <Button
          variant="ghost"
          asChild
          className="w-full justify-start gap-3 font-normal sidebar-collapsed:justify-center sidebar-collapsed:px-0"
        >
          <Link href="/design" title="Hệ thống thiết kế">
            <Palette aria-hidden />
            <span className="sidebar-collapsed:sr-only">Hệ thống thiết kế</span>
          </Link>
        </Button>
        <Button
          variant="ghost"
          onClick={toggleSidebar}
          className="w-full justify-start gap-3 font-normal sidebar-collapsed:justify-center sidebar-collapsed:px-0"
          aria-label="Thu gọn hoặc mở rộng thanh bên"
        >
          <PanelLeftClose className="sidebar-collapsed:hidden" aria-hidden />
          <PanelLeftOpen className="hidden sidebar-collapsed:block" aria-hidden />
          <span className="sidebar-collapsed:sr-only">Thu gọn</span>
        </Button>
      </div>
    </aside>
  );
}
