"use client";

import { Moon, Sun } from "lucide-react";

import { AccountLink } from "@/components/account/account-link";
import { Button } from "@/components/ui/button";
import { settingsStore, useSettings } from "@/lib/settings";
import { toggleTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Learning preferences that apply on every page: pinyin, reading speed, theme. */
export function Controls() {
  const { showPinyin, speechRate } = useSettings();
  return (
    <div className="flex items-center gap-1.5">
      <Button
        variant="outline"
        size="sm"
        aria-pressed={showPinyin}
        className={cn(showPinyin && "border-primary text-primary")}
        onClick={() => settingsStore.set((s) => ({ ...s, showPinyin: !s.showPinyin }))}
      >
        Pinyin: {showPinyin ? "bật" : "tắt"}
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="tabular-nums"
        aria-label={`Tốc độ đọc ${speechRate === 1 ? "1.0" : "0.75"}x, bấm để đổi`}
        onClick={() => settingsStore.set((s) => ({ ...s, speechRate: s.speechRate === 1 ? 0.75 : 1 }))}
      >
        {speechRate === 1 ? "1.0x" : "0.75x"}
      </Button>
      <Button variant="ghost" size="icon" aria-label="Đổi giao diện sáng / tối" onClick={toggleTheme}>
        <Sun className="hidden dark:block" />
        <Moon className="dark:hidden" />
      </Button>
      <AccountLink />
    </div>
  );
}
