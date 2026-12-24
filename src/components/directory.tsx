"use client";

import Link from "next/link";
import { controlledButton } from "../lib/utils";
import { useRemovalFocus } from "./use-removal-focus";
import { useState } from "react";
import { usePreferences } from "./preferences";
import { Calculator, Check, Clock3, FileText, Globe, ImageIcon, ShieldCheck, History, Search, SearchX, Star } from "lucide-react";
import { categoryAnchor, categoryPresentation } from "../lib/category-presentation";
import { groupTools, tools, type Tool } from "../lib/tools";
import { EmptyState } from "./empty-state";

export function FavoriteButton({ tool, className = "", buttonRef }: { tool: Tool; className?: string; buttonRef?: React.Ref<HTMLButtonElement> }) {
  const { state, save, snapshot } = usePreferences();
  const favorite = state.favorites.includes(tool.id);
  return (
    <button {...controlledButton}
      ref={buttonRef}
      className={`icon-button aria-pressed:text-accent ${className}`}
      aria-label={favorite ? `Remove ${tool.name} from favorites` : `Add ${tool.name} to favorites`}
      disabled={!snapshot}
      aria-pressed={favorite}
      onClick={() => void save({ action: "favorite", tool, selected: !favorite })}
    >
      <Star size={20} fill={favorite ? "currentColor" : "none"} aria-hidden />
    </button>
  );
}

function ToolCard({ tool, saved, buttonRef }: { tool: Tool; saved?: boolean; buttonRef?: React.Ref<HTMLButtonElement> }) {
  const Heading = saved ? "h2" : "h3";
  const Icon = tool.icon;
  return (
    <article className={`panel relative hover:border-accent ${categoryPresentation[tool.category].tone}`}>
      <Link href={tool.route} className="block h-full rounded-2xl p-5">
        <Icon className="mb-3 category-ink" aria-hidden />
        <Heading className="font-semibold">{tool.name}</Heading>
        <p className="mt-1 text-sm text-muted-foreground">{tool.description}</p>
      </Link>
      <FavoriteButton buttonRef={buttonRef} tool={tool} className="absolute top-2 right-2" />
    </article>
  );
}

export function SavedTools({ list }: { list: "favorites" | "recents" }) {
  const { state } = usePreferences();
  const favorites = list === "favorites";
  const ids = favorites ? state.favorites : state.recents.map((entry) => entry.toolId);
  const visible = ids.map((id) => tools.find((tool) => tool.available && tool.id === id))
    .filter((tool) => tool !== undefined);
  const removalRef = useRemovalFocus(visible.map(tool => tool.id), "favorites-title");
  if (!visible.length) {
    return favorites ? (
      <EmptyState icon={Star} title="No favorites yet">
        Tools you star will appear here when available.
      </EmptyState>
    ) : (
      <EmptyState icon={History} title="No recent tools">
        Available tools will appear here after you visit them.
      </EmptyState>
    );
  }
  return (
    <div className="card-grid">
      {visible.map((tool) => <ToolCard key={tool.id} tool={tool} saved
        buttonRef={favorites ? removalRef(tool.id) : undefined} />)}
    </div>
  );
}

export function DirectoryResults({ registry, query }: { registry: readonly Tool[]; query: string }) {
  const groups = groupTools(registry, query);

  if (!groups.size) {
    return query.trim() ? (
      <EmptyState title="No matching tools" icon={SearchX}>
        No available tools match your search. Try another keyword or clear the search.
      </EmptyState>
    ) : (
      <EmptyState title="Tools are in development">
        The first tools will appear here by category as they become available.
      </EmptyState>
    );
  }

  return <div className="category-grid">
    {Array.from(groups, ([category, entries]) => {
      const config = categoryPresentation[category as Tool["category"]];
      const Icon = config.icon;
      return <section id={categoryAnchor(category)} key={category} className={`category-card ${config.tone}`} aria-labelledby={`category-${entries[0].id}`}>
        <header className="category-heading">
          <span className="category-icon"><Icon size={20} aria-hidden /></span>
          <div className="min-w-0">
            <h2 id={`category-${entries[0].id}`} className="font-semibold">{category}</h2>
            <p className="text-sm text-muted-foreground">{config.description}</p>
          </div>
          <span className="category-count" aria-label={`${entries.length} tools`}>{entries.length}</span>
        </header>
        <ul className="category-tools">
          {entries.map((tool) => <li key={tool.id} className="category-tool">
            <Link href={tool.route} className="category-tool-link">
              <tool.icon size={18} aria-hidden className="category-ink" />
              <span className="min-w-0">
                <span className="block font-medium">{tool.name}</span>
                <span className="block text-sm text-muted-foreground">{tool.description}</span>
              </span>
            </Link>
            <FavoriteButton tool={tool} className="category-favorite" />
          </li>)}
        </ul>
      </section>;
    })}
  </div>;
}

function HeadsetArt() {
  return <div aria-hidden className="headset-art">
    <svg viewBox="0 0 400 280" fill="none" stroke="currentColor">
      <defs>
        <linearGradient id="band" x2="0" y2="1">
          <stop stopColor="#58dfc2"/><stop offset="1" stopColor="#07897d"/>
        </linearGradient>
        <linearGradient id="cup">
          <stop stopColor="#0b736c"/><stop offset="1" stopColor="#39ccb1"/>
        </linearGradient>
      </defs>
      <circle cx="200" cy="140" r="124" fill="currentColor" fillOpacity=".05" strokeOpacity=".13"/>
      <ellipse cx="200" cy="140" rx="185" ry="82" transform="rotate(-15 200 140)" strokeOpacity=".35" strokeDasharray="4 6"/>
      <ellipse cx="202" cy="250" rx="84" ry="6" fill="currentColor" opacity=".09"/>
      <path d="M111 157v-26a89 89 0 0 1 178 0v26" stroke="#113f43" strokeWidth="15"/>
      <path d="M111 130a89 89 0 0 1 178 0" stroke="url(#band)" strokeWidth="21" strokeLinecap="round"/>
      <path d="M121 83a93 93 0 0 1 138-25" stroke="white" strokeWidth="3" opacity=".55" strokeLinecap="round"/>
      {[false,true].map(right => <g key={String(right)} transform={right ? "translate(400 0) scale(-1 1)" : undefined}>
        <g transform="rotate(-10 127 165)" stroke="none">
          <rect x="93" y="139" width="36" height="56" rx="18" fill="#123f43"/>
          <rect x="104" y="128" width="36" height="77" rx="17" fill="url(#cup)"/>
          <rect x="128" y="124" width="25" height="84" rx="12" fill="#12373c"/>
          <rect x="135" y="131" width="10" height="69" rx="5" fill="#27545a"/>
        </g>
      </g>)}
      <path d="M289 177q0 52-75 52" stroke="light-dark(#123f43, #78cbbe)" strokeWidth="9"/>
      <circle cx="289" cy="177" r="6" fill="#72ebcb" stroke="#114948" strokeWidth="3"/>
      <rect x="184" y="218" width="44" height="21" rx="10" fill="light-dark(#123f43, #07897d)" stroke="none"/>
      <path d="M195 229h11" stroke="#67e5c4" strokeWidth="4" strokeLinecap="round"/>
      <path d="M41 155h14m-7-7v14m268 47h16m-8-8v16" strokeWidth="3" strokeLinecap="round"/>
      <circle cx="290" cy="31" r="4" fill="currentColor"/>
    </svg>
    <FileText/><Clock3/><ImageIcon/><Calculator/>
  </div>;
}

export function Directory() {
  const [query, setQuery] = useState("");

  return (
    <>
      <section className="landing">
        <div>
          <div className="landing-meta flex items-center gap-3 text-sm font-medium text-accent">
            <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-surface">Free</span>
            <span>No account required · <span className="whitespace-nowrap">Browser-based</span></span>
          </div>
          <h1>Essential tools for the <span className="text-accent">way you work.</span></h1>
          <p className="mb-5 max-w-xl text-muted-foreground">A curated toolkit built for BPO professionals, virtual assistants and freelancers. The tools you actually need, without the clutter.</p>
          <label className="flex items-center gap-3 rounded-xl border border-control bg-surface px-4 focus-within:ring-2 focus-within:ring-accent">
            <Search size={20} className="text-muted-foreground" aria-hidden />
            <span className="sr-only">Search tools</span>
            <input
              type="search"
              placeholder="Search tools"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-13 w-full min-w-0 placeholder:text-muted-foreground focus-visible:outline-none"
            />
          </label>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
            <li><ShieldCheck aria-hidden/>Local file processing</li>
            <li><Globe aria-hidden/>Open source</li>
            <li><Check aria-hidden/>No sign-up</li>
          </ul>
        </div>
        <HeadsetArt />
      </section>
      <div aria-live="polite">
        <DirectoryResults registry={tools} query={query} />
      </div>
    </>
  );
}
