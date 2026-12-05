"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, Palette } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

import { Logo } from "./logo";
import { NavLinks } from "./nav-links";

/** Slide-in navigation for phones and tablets (below lg). */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Mở menu điều hướng">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left">
        <SheetTitle className="sr-only">Menu điều hướng</SheetTitle>
        <SheetDescription className="sr-only">Các mục chính của Mushmallow English</SheetDescription>
        <div className="flex h-16 items-center px-4">
          <Link href="/dashboard" onClick={close}>
            <Logo />
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-3">
          <NavLinks onNavigate={close} />
        </div>
        <div className="border-t border-sidebar-border p-3">
          <Button variant="ghost" asChild className="w-full justify-start gap-3 font-normal">
            <Link href="/design" onClick={close}>
              <Palette aria-hidden />
              Hệ thống thiết kế
            </Link>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
