"use client";

import { TimerProvider, TimerBadge } from "./timer";
import { NotesProvider } from "./notes";
import { HoursSession } from "./hours-session";
import { ChecklistResets } from "./checklists";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { History, House, Menu, PanelLeftClose, PanelLeftOpen, Settings, Star, X } from "lucide-react";
import { version } from "../../package.json";
import { groupTools, tools } from "@/lib/tools";
import { cn, controlledButton } from "@/lib/utils";
import { ThemePicker } from "./theme";
import { PreferencesContext, StorageNotice, useLocalPreferences } from "./preferences";

const pages = [
  { name: "Home", route: "/", icon: House },
  { name: "Favorites", route: "/favorites", icon: Star },
  { name: "Recently Used", route: "/recent", icon: History },
];
const categories = groupTools(tools);

function Navigation({ compact = false, close }: { compact?: boolean; close?: () => void }) {
  const path = usePathname();

  function item({ name, route, icon: Icon }: typeof pages[number]) {
    return (
      <Link
        key={route}
        href={route}
        title={compact ? name : undefined}
        aria-current={path === route ? "page" : undefined}
        // Keep navigation links in the Tab sequence when WebKit skips implicit link stops.
        tabIndex={0}
        onClick={close}
        className={cn(
          "flex min-h-11 items-center gap-3 rounded-lg px-3 text-[0.95rem] font-medium text-muted-foreground hover:bg-hover",
          "aria-[current=page]:bg-selected aria-[current=page]:font-semibold aria-[current=page]:text-accent",
          compact && "justify-center",
        )}
      >
        <Icon size={20} aria-hidden />
        <span className={compact ? "sr-only" : undefined}>{name}</span>
      </Link>
    );
  }

  return (
    <nav aria-label="Main" className="flex flex-1 flex-col gap-1 px-3 py-5">
      {pages.map(item)}
      {Array.from(categories, ([category, entries]) => (
        <section key={category} className="mt-5 space-y-1">
          <h2 className={compact ? "sr-only" : "px-3 text-sm text-muted-foreground"}>{category}</h2>
          {entries.map(item)}
        </section>
      ))}
      <div className="mt-auto pt-6">
        <div className="border-t pt-3">{item({ name: "Settings", route: "/settings", icon: Settings })}</div>
      </div>
    </nav>
  );
}

function Brand() {
  return (
    <span className="wordmark">
      <span><strong className="font-extrabold text-accent">BPO</strong> Essentials</span>
    </span>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const [compact, setCompact] = useState(false);
  const [drawer, setDrawer] = useState<HTMLDialogElement | null>(null);
  const path = usePathname();
  const preferences = useLocalPreferences(path);
  const Toggle = compact ? PanelLeftOpen : PanelLeftClose;

  const closeDrawer = useCallback(() => drawer?.close(), [drawer]);
  useLayoutEffect(closeDrawer, [closeDrawer, path]);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 56rem)");
    const handleChange = () => {
      if (desktop.matches) closeDrawer();
    };
    desktop.addEventListener("change", handleChange);
    return () => desktop.removeEventListener("change", handleChange);
  }, [closeDrawer]);

  return (
    <PreferencesContext value={preferences}>
      <HoursSession><TimerProvider><NotesProvider path={path}><ChecklistResets />
      <div data-theme={preferences.state.theme} className="flex min-h-dvh flex-col">
        <a href="#content" className="sr-only focus:not-sr-only focus:bg-surface focus:p-3">
          Skip to content
        </a>
        <header className="flex min-h-16 flex-wrap items-center gap-2 border-b bg-surface px-[min(3vw,1.25rem)] py-2 sm:min-h-18">
          <button
            aria-label="Open navigation"
            {...controlledButton}
            disabled={!drawer}
            aria-haspopup="dialog"
            className="icon-button min-[56rem]:hidden"
            onClick={() => drawer?.showModal()}
          >
            <Menu size={22} aria-hidden />
          </button>
          <Link href="/" aria-label="BPO Essentials home" className="flex min-w-0 flex-1 sm:flex-none"><Brand /></Link>
          <button
            aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
            {...controlledButton}
            disabled={!drawer}
            aria-expanded={!compact}
            aria-controls="sidebar"
            className="icon-button ml-1 hidden min-[56rem]:grid"
            onClick={() => setCompact(!compact)}
          >
            <Toggle size={20} aria-hidden />
          </button>
          <div className="ml-auto flex flex-wrap items-center gap-3">
            <span className="version-label hidden text-sm text-muted-foreground sm:inline">v{version}</span>
            <TimerBadge />
            <ThemePicker compact />
            <Link aria-label="Settings" title="Settings" href="/settings" className="icon-button">
              <Settings size={21} aria-hidden />
            </Link>
          </div>
        </header>

        <div className="flex flex-1">
          <aside id="sidebar" className={cn(
            "hidden sticky top-0 h-dvh overflow-y-auto shrink-0 border-r bg-surface min-[56rem]:flex",
            compact ? "w-18" : "w-[min(15rem,34vw)]",
          )}>
            <Navigation compact={compact} />
          </aside>
          <main id="content" tabIndex={-1} className="mx-auto w-full min-w-0 max-w-5xl px-[min(5vw,1.25rem)] pb-8 sm:px-[min(5vw,3.5rem)] sm:pb-12">
            <StorageNotice />
            {children}
          </main>
        </div>

        <dialog
          ref={setDrawer}
          aria-label="Navigation"
          className="m-0 h-dvh max-h-none w-80 max-w-[90vw] bg-surface text-foreground backdrop:bg-black/45"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeDrawer();
          }}
        >
          <div className="flex min-h-full flex-col">
            <div className="flex min-h-16 items-center justify-between gap-2 border-b px-3 py-2">
              <Brand />
              <button aria-label="Close navigation" className="icon-button" onClick={closeDrawer}>
                <X size={22} aria-hidden />
              </button>
            </div>
            <Navigation close={closeDrawer} />
            <p className="px-6 pb-5 text-sm text-muted-foreground">v{version}</p>
          </div>
        </dialog>
      </div>
    </NotesProvider></TimerProvider></HoursSession>
    </PreferencesContext>
  );
}
