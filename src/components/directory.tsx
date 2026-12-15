"use client";

import Link from "next/link";
import { controlledButton } from "../lib/utils";
import { useRemovalFocus } from "./use-removal-focus";
import { useState } from "react";
import { usePreferences } from "./preferences";
import { History, Search, SearchX, Star, Type, Clock3, ListChecks, MessagesSquare, BriefcaseBusiness, FileText, Image, Captions, Palette, FolderKanban, Code2, type LucideIcon } from "lucide-react";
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
    <article className="panel relative hover:border-accent">
      <Link href={tool.route} prefetch={tool.id !== "holiday-calendar"} className="block h-full rounded-2xl p-5">
        <Icon className="mb-3 text-accent" aria-hidden />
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
      return <section key={category} className={`category-card ${config.tone}`} aria-labelledby={`category-${entries[0].id}`}>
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
            <Link href={tool.route} prefetch={tool.id !== "holiday-calendar"} className="category-tool-link">
              <tool.icon size={18} aria-hidden className="text-muted-foreground" />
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

const categoryPresentation: Record<Tool["category"], { icon: LucideIcon; description: string; tone: string }> = {
  "Text Utilities": { icon: Type, description: "Count, convert and refine text.", tone: "tone-teal" },
  "Time & Scheduling": { icon: Clock3, description: "Coordinate time, dates and schedules.", tone: "tone-blue" },
  Productivity: { icon: ListChecks, description: "Plan focused work and keep track of tasks.", tone: "tone-green" },
  Communication: { icon: MessagesSquare, description: "Prepare clear replies and spoken references.", tone: "tone-violet" },
  "Work & Billing": { icon: BriefcaseBusiness, description: "Calculate hours, metrics and invoices.", tone: "tone-amber" },
  "PDF Utilities": { icon: FileText, description: "Combine, extract, sign and export documents.", tone: "tone-rose" },
  "Image Utilities": { icon: Image, description: "Resize, compress and convert images.", tone: "tone-orange" },
  "Social Media": { icon: Captions, description: "Prepare captions and organize hashtags.", tone: "tone-pink" },
  "Design Utilities": { icon: Palette, description: "Explore type and build color palettes.", tone: "tone-indigo" },
  "File Utilities": { icon: FolderKanban, description: "Organize files with predictable results.", tone: "tone-cyan" },
  "Developer Utilities": { icon: Code2, description: "Format data and encode text locally.", tone: "tone-slate" },
};

export function Directory() {
  const [query, setQuery] = useState("");

  return (
    <>
      <label className="mb-6 flex items-center gap-3 rounded-xl border border-control bg-surface px-4 focus-within:ring-2 focus-within:ring-accent">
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
      <div aria-live="polite">
        <DirectoryResults registry={tools} query={query} />
      </div>
    </>
  );
}
