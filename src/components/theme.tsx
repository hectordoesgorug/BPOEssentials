"use client";

import { createContext, useContext } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const modes = { system: Monitor, light: Sun, dark: Moon };
export type Theme = keyof typeof modes;

export const ThemeContext = createContext<{
  theme: Theme;
  setTheme: (value: Theme) => void;
} | null>(null);

export function ThemePicker({ compact = false }: { compact?: boolean }) {
  const state = useContext(ThemeContext);
  if (!state) throw new Error("ThemePicker requires a shell");

  return (
    <div role="group" aria-label="Appearance" className={cn(
      "flex rounded-xl border bg-background p-1",
      compact ? "hidden sm:flex" : "max-w-md",
    )}>
      {(Object.keys(modes) as Theme[]).map((mode) => {
        const Icon = modes[mode];
        const label = mode[0].toUpperCase() + mode.slice(1);
        return (
          <button
            key={mode}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={state.theme === mode}
            onClick={() => state.setTheme(mode)}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg text-sm font-medium text-muted-foreground hover:bg-hover",
              "aria-pressed:bg-selected aria-pressed:text-accent aria-pressed:ring-1 aria-pressed:ring-accent",
              compact ? "h-9 w-10" : "min-h-12 flex-1 flex-col py-2 sm:flex-row",
            )}
          >
            <Icon size={18} aria-hidden />
            {!compact && label}
          </button>
        );
      })}
    </div>
  );
}
