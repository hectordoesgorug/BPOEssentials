"use client";

import Link from "next/link";
import { useState } from "react";
import { usePreferences } from "./preferences";
import { History, Search, SearchX, Star } from "lucide-react";
import { groupTools, tools, type Tool } from "../lib/tools";
import { EmptyState } from "./empty-state";

export function FavoriteButton({ tool, className = "" }: { tool: Tool; className?: string }) {
  const { state, save, snapshot } = usePreferences();
  const favorite = state.favorites.includes(tool.id);
  return (
    <button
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

function ToolCard({ tool }: { tool: Tool }) {
  const Icon = tool.icon;
  return (
    <article className="panel relative hover:border-accent">
      <Link href={tool.route} className="block h-full rounded-2xl p-5">
        <Icon className="mb-3 text-accent" aria-hidden />
        <h3 className="font-semibold">{tool.name}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{tool.description}</p>
      </Link>
      <FavoriteButton tool={tool} className="absolute top-2 right-2" />
    </article>
  );
}

export function SavedTools({ list }: { list: "favorites" | "recents" }) {
  const { state } = usePreferences();
  const favorites = list === "favorites";
  const ids = favorites ? state.favorites : state.recents.map((entry) => entry.toolId);
  const visible = ids.map((id) => tools.find((tool) => tool.available && tool.id === id))
    .filter((tool) => tool !== undefined);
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
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {visible.map((tool) => <ToolCard key={tool.id} tool={tool} />)}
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

  return Array.from(groups, ([category, entries]) => (
    <section key={category} className="mb-8">
      <h2 className="mb-3 text-lg font-semibold">{category}</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {entries.map((tool) => <ToolCard key={tool.id} tool={tool} />)}
      </div>
    </section>
  ));
}

export function Directory() {
  const [query, setQuery] = useState("");

  return (
    <>
      <label className="mb-6 flex items-center gap-3 rounded-xl border border-control bg-surface px-4 focus-within:ring-2 focus-within:ring-accent">
        <Search size={20} className="text-muted-foreground" aria-hidden />
        <span className="sr-only">Search tools</span>
        <input
          type="search"
          placeholder="Search tools or keywords"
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
