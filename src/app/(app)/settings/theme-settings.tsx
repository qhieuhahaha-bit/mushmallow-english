"use client";

import { THEME_OPTIONS, useThemePreference } from "@/components/layout/theme-toggle";
import { applyThemePreference } from "@/lib/theme";
import { cn } from "@/lib/utils";

export function ThemeSettings() {
  const pref = useThemePreference();
  return (
    <fieldset className="space-y-3">
      <legend className="font-semibold">Giao diện</legend>
      <div className="grid gap-3 sm:grid-cols-3">
        {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
          <label
            key={value}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-xl border bg-card p-4 transition-colors",
              "has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
              pref === value ? "border-ring bg-butter-soft" : "hover:bg-accent",
            )}
          >
            <input
              type="radio"
              name="theme"
              value={value}
              checked={pref === value}
              onChange={() => applyThemePreference(value)}
              className="sr-only"
            />
            <Icon className="size-5" aria-hidden />
            <span className="font-medium">{label}</span>
          </label>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">Lựa chọn được lưu trên thiết bị này.</p>
    </fieldset>
  );
}
