"use client";

import { usePreferences } from "./preferences";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn, controlledButton } from "@/lib/utils";
import { segmentGroup, segmentBase, segmentSelected, segmentIdle } from "./segmented";

const modes = { system: Monitor, light: Sun, dark: Moon };
type Theme = keyof typeof modes;

export function ThemePicker({ compact = false }: { compact?: boolean }) {
  const { state, save, snapshot } = usePreferences();

  return (
    <div role="group" aria-label="Appearance" className={cn(
      segmentGroup,
      compact ? "hidden sm:flex" : "max-w-md flex-wrap",
    )}>
      {(Object.keys(modes) as Theme[]).map((mode) => {
        const Icon = modes[mode];
        const label = mode[0].toUpperCase() + mode.slice(1);
        return (
          <button {...controlledButton}
            key={mode}
            disabled={!snapshot}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={state.theme === mode}
            onClick={() => void save({ action: "theme", theme: mode })}
            className={cn(
              segmentBase, state.theme === mode ? segmentSelected : segmentIdle,
              compact ? "h-9 w-10 px-2" : "min-h-11 gap-2",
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
