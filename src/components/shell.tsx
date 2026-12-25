"use client";

import { routePath } from "@/lib/site-path";
import { TimerProvider, TimerBadge } from "./timer";
import { NotesProvider } from "./notes";
import { HoursSession } from "./hours-session";
import { ChecklistResets } from "./checklists";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, History, House, Info, Menu, PanelLeftClose, PanelLeftOpen, Settings, Star, X } from "lucide-react";
import { version } from "../../package.json";
import { groupTools, tools, type Tool } from "@/lib/tools";
import { categoryPresentation } from "../lib/category-presentation";
import { SiteFooter } from "./site-footer";
import { cn, controlledButton } from "@/lib/utils";
import { ThemePicker } from "./theme";
import { PreferencesContext, StorageNotice, useLocalPreferences } from "./preferences";

const pages = [
  { name: "Home", route: "/", icon: House },
  { name: "Favorites", route: "/favorites", icon: Star },
  { name: "Recently Used", route: "/recent", icon: History },
  { name: "About", route: "/about", icon: Info },
];
const categories = groupTools(tools);
const cappedTools = new Set(["world-clock", "time-zone-converter", "meeting-planner",
  "date-working-days-calculator", "holiday-calendar", "focus-break-timer", "daily-checklist",
  "color-picker", "unit-converter", "lorem-ipsum-generator", "notes", "keyboard-shortcut-directory", "communication-templates", "phonetic-alphabet", "typing-speed-test",
  "sales-conversion-tracker", "qa-call-chat-audit-scorecard", "file-text-encrypt-decrypt", "phone-number-formatter"]);
const expandedDeveloperTools = new Set(["json-formatter-validator", "base64-encoder-decoder", "url-encoder-decoder"]);

type Category = Tool["category"];
const shortCategories: Partial<Record<Category, string>> = {
  "Text Utilities": "Text", "PDF Utilities": "PDF", "Image Utilities": "Image",
  "Design Utilities": "Design", "File Utilities": "File", "Developer Utilities": "Developer",
};
function currentCategory(path:string):Category|undefined {
  return tools.find(tool=>tool.available && tool.route===path)?.category;
}

function revealCurrent(container: HTMLElement | null) {
  const item = container?.querySelector('[aria-current="page"]') ?? container?.querySelector('[aria-description]');
  if (!container || !item) return;
  const bounds = container.getBoundingClientRect(), rect = item.getBoundingClientRect();
  const bottom = Math.min(bounds.bottom, window.innerHeight);
  if (rect.top < bounds.top || rect.bottom > bottom) {
    container.scrollTop += rect.top - bounds.top - (bottom - bounds.top - rect.height) / 2;
  }
}

function Navigation({ compact = false, close, expanded, toggle, openSidebar }: {
  compact?: boolean; close?: () => void; expanded:ReadonlySet<Category>;
  toggle:(category:Category,open?:boolean)=>void; openSidebar?:()=>void;
}) {
  const path=routePath(usePathname()), id=useId();
  function item({name,route,icon:Icon}:typeof pages[number], tone?:string) {
    return <Link key={route} href={route} title={compact?name:undefined}
      aria-current={path===route?"page":undefined} tabIndex={0} onClick={close}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-lg px-3 text-[0.875rem] font-medium text-muted-foreground hover:bg-hover",
        "aria-[current=page]:bg-selected aria-[current=page]:font-semibold aria-[current=page]:text-foreground",
        compact&&"justify-center",tone
      )}>
      <Icon size={20} aria-hidden className={tone?"category-ink":undefined}/>
      <span className={compact?"sr-only":tone?"text-[13.5px]":undefined}>{name}</span>
    </Link>;
  }
  return <nav aria-label="Main" className="flex flex-1 flex-col gap-1 px-3 py-5">
    {pages.map(page=>item(page))}
    {Array.from(categories,([name,entries],index)=>{
      const category=name as Category, config=categoryPresentation[category], Icon=config.icon;
      const isOpen=expanded.has(category), active=currentCategory(path)===category;
      const Chevron=isOpen?ChevronDown:ChevronRight;
      return <section key={category} className={cn("mt-2",config.tone)}>
        <button type="button" title={compact?category:undefined} aria-label={category}
          aria-expanded={compact?false:isOpen} aria-controls={compact?undefined:id+index}
          aria-description={active?"Current tool: "+tools.find(tool=>tool.route===path)?.name:undefined}
          className={cn("flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left text-[0.8125rem] font-semibold hover:bg-hover",
            compact&&"justify-center",active&&"bg-selected")}
          onClick={()=>{if(compact){toggle(category,true);openSidebar?.();}else toggle(category);}}>
          <span className="category-icon nav-category-icon"><Icon size={18} aria-hidden/></span>
          {!compact&&<><span className="min-w-0 flex-1">{shortCategories[category] ?? category}</span>
            <span className="text-xs text-muted-foreground">{entries.length}</span><Chevron size={16} aria-hidden/></>}
        </button>
        {!compact&&<ul id={id+index} hidden={!isOpen} className="nav-category-tools">
          {entries.map(tool=><li key={tool.id}>{item({...tool,icon:tool.icon},config.tone)}</li>)}
        </ul>}
      </section>;
    })}
    <div className="mt-auto pt-6"><div className="border-t pt-3">
      {item({name:"Settings",route:"/settings",icon:Settings})}
    </div></div>
  </nav>;
}

function Brand() {
  return (
    <span className="wordmark">
      <span className="sr-only">BPO Essentials</span>
      <svg aria-hidden="true" focusable="false" viewBox="39 39 815 115">
        <g fontFamily="Arial, Helvetica, sans-serif" fontWeight="800" fontSize="96">
          <text x="50" y="133" className="fill-accent" textLength="128" lengthAdjust="spacingAndGlyphs">BP</text>
          <text x="232" y="133" className="fill-accent" textAnchor="middle">O</text>
          <text x="298" y="133" fill="currentColor">Essentials</text>
        </g>
        <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M188 98v-3c0-25 19-45 44-45s44 20 44 45v3" strokeWidth="7" />
          <path d="M276 123c-2 14-11 23-26 24" strokeWidth="6" />
        </g>
        <g fill="currentColor">
          <rect x="181" y="94" width="14" height="30" rx="7" />
          <rect x="269" y="94" width="14" height="30" rx="7" />
          <circle cx="248" cy="147" r="6" />
        </g>
      </svg>
    </span>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const [compact, setCompact] = useState(false);
  const [drawer, setDrawer] = useState<HTMLDialogElement | null>(null);
  const path = routePath(usePathname());
  const tool = tools.find(entry => entry.route === path);
  const capped = !!tool && (cappedTools.has(tool.id) || tool.id === "font-browser-preview" || tool.id === "bulk-file-renamer" || tool.category === "Diagnostics" ||
    (tool.category === "Developer Utilities" && !expandedDeveloperTools.has(tool.id)));
  const isToolPage = path.startsWith("/tools/") && !capped;
  // Keep narrow pages outside the container so their existing queries stay unchanged.
  const preferences = useLocalPreferences(path);
  const [resetVersion, setResetVersion] = useState(0);
  const restoreResetFocus = useRef(false);
  useEffect(() => {
    const reset = (event: Event) => {
      const id = (event as CustomEvent<string>).detail;
      if (tools.some(tool => tool.id === id && tool.route === path)) {
        restoreResetFocus.current = document.activeElement?.hasAttribute("data-tool-reset") ?? false;
        setResetVersion(n => n + 1);
      }
    };
    window.addEventListener("bpo-tool-reset", reset);
    return () => window.removeEventListener("bpo-tool-reset", reset);
  }, [path]);
  useLayoutEffect(() => {
    if (restoreResetFocus.current) {
      document.querySelector<HTMLButtonElement>("#content [data-tool-reset]")?.focus();
      restoreResetFocus.current = false;
    }
  }, [resetVersion]);
  const [expansion,setExpansion]=useState(()=>({path,open:new Set<Category>(currentCategory(path)?[currentCategory(path)!]:[])}));
  if(expansion.path!==path){
    const open=new Set(expansion.open),category=currentCategory(path);
    if(category)open.add(category);
    setExpansion({path,open});
  }
  function toggleCategory(category:Category,open?:boolean){
    setExpansion(previous=>{
      const next=new Set(previous.open);
      if(open??!next.has(category))next.add(category);else next.delete(category);
      return {path,open:next};
    });
  }
  const sidebar = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const reveal = () => revealCurrent(sidebar.current);
    reveal();
    window.addEventListener("resize", reveal);
    return () => window.removeEventListener("resize", reveal);
  }, [path, compact]);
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
            onClick={() => { drawer?.showModal(); revealCurrent(drawer); }}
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
          <aside ref={sidebar} id="sidebar" className={cn(
            "hidden sticky top-0 h-dvh overflow-y-auto shrink-0 border-r bg-surface min-[56rem]:flex",
            compact ? "w-18" : "w-[min(15rem,34vw)]",
          )}>
            <Navigation compact={compact} expanded={expansion.open} toggle={toggleCategory} openSidebar={()=>setCompact(false)}/>
          </aside>
          <div className={cn("flex min-w-0 flex-1 flex-col", isToolPage && "min-[1280px]:@container")}>
            <main id="content" tabIndex={-1} className={cn(
              "mx-auto w-full min-w-0 px-[min(5vw,1.25rem)] pb-8 sm:px-[min(5vw,3.5rem)] sm:pb-12",
              path === "/" ? "max-w-[90rem]" : "max-w-5xl",
              isToolPage && "@[1280px]:max-w-none @[1280px]:px-8",
            )}>
              <StorageNotice />
              <div key={path + ":" + resetVersion} className={tool?.available ? `tool-category-panels ${categoryPresentation[tool.category].tone}` : undefined}>{children}</div>
            </main>
            <SiteFooter />
          </div>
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
            <div className="sticky top-0 z-10 flex min-h-16 items-center justify-between gap-2 border-b bg-surface px-3 py-2">
              <Brand />
              <button aria-label="Close navigation" className="icon-button" onClick={closeDrawer}>
                <X size={22} aria-hidden />
              </button>
            </div>
            <Navigation close={closeDrawer} expanded={expansion.open} toggle={toggleCategory}/>
            <p className="px-6 pb-5 text-sm text-muted-foreground">v{version}</p>
          </div>
        </dialog>
      </div>
    </NotesProvider></TimerProvider></HoursSession>
    </PreferencesContext>
  );
}
