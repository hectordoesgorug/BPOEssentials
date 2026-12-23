"use client";

import Link from "next/link";
import { ChevronRight, Share2 } from "lucide-react";
import { useState } from "react";
import { categoryAnchor } from "@/lib/category-presentation";
import type { Tool } from "@/lib/tools";

export function Breadcrumbs({ tool }: { tool: Tool }) {
  return <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
    <Link className="hover:underline" href="/">Home</Link>
    <ChevronRight size={14} aria-hidden />
    <Link className="hover:underline" href={"/#" + categoryAnchor(tool.category)}>{tool.category}</Link>
    <ChevronRight size={14} aria-hidden />
    <span aria-current="page">{tool.name}</span>
  </nav>;
}

export function ShareButton({ tool }: { tool: Tool }) {
  const url = "https://bpo-essentials.vercel.app" + tool.route;
  const [result, setResult] = useState<"idle" | "copied" | "manual">("idle");
  async function share() {
    setResult("idle");
    if (navigator.share) {
      try {
        await navigator.share({ url });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setResult("copied");
    } catch {
      setResult("manual");
    }
  }
  return <div className="relative" onKeyDown={event => {
    if (event.key === "Escape") {
      event.currentTarget.querySelector("button")?.focus();
      setResult("idle");
    }
  }} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setResult("idle");
  }}>
    <button className="icon-button border bg-surface" type="button" aria-label="Share" title="Share" onClick={share}>
      <Share2 size={19} aria-hidden />
    </button>
    <div role="status" className="absolute top-full -right-12 z-20 mt-2 w-max max-w-[min(18rem,72vw)] rounded-lg border bg-surface p-3 text-sm shadow-lg empty:hidden">
      {result === "copied" && "Link copied."}
      {result === "manual" && <label>Clipboard unavailable. Copy this link manually.
        <input className="tool-field mt-2 w-full" readOnly value={url} onFocus={event => event.target.select()} />
      </label>}
    </div>
  </div>;
}
