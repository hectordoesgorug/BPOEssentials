"use client";
import { routePath } from "@/lib/site-path";
import { ClearButton } from "@/components/clear-button";


import { Breadcrumbs, ShareButton } from "./tool-navigation";
import { Copy } from "lucide-react";
import { controlledButton } from "@/lib/utils";
import { useRef, useState } from "react";
import { ToolReset } from "./tool-reset";
import { usePathname } from "next/navigation";
import { tools } from "@/lib/tools";
import { categoryPresentation } from "../lib/category-presentation";
import { FavoriteButton } from "./directory";

export function TextWorkspace({ id, children }: { id: string; children: React.ReactNode }) {
  const path = routePath(usePathname());
  const tool = tools.find((entry) => entry.id === id);
  if (!tool) throw new Error("Missing tool registration");
  const Icon = tool.icon;
  const [name, suffix] = tool.name.split("/");

  return (
    <>
      <Breadcrumbs tool={tool} />
      <div className="workspace-heading mb-7 flex items-start gap-3">
        <span className={`category-icon mt-1 ${categoryPresentation[tool.category].tone}`}><Icon aria-hidden /></span>
        <div className="workspace-title min-w-0 flex-1">
          <h1 className="leading-tight">{name}{suffix && <>/<wbr />{suffix}</>}</h1>
          <p className="mt-2 text-muted-foreground">{tool.description}</p>
        </div>
        <div className="workspace-actions flex flex-wrap items-start justify-end gap-2">
          <ToolReset key={path} id={id} />
          <ShareButton tool={tool} />
          <FavoriteButton tool={tool} className="border bg-surface" />
        </div>
      </div>
      {children}
    </>
  );
}

const inputLimit = 200_000;

export function SourceText({ value, onChange, onClear, clearDescription = "Clear the source text.", children }: {
  value: string;
  onChange: (text: string) => void;
  clearDescription?: string;
  onClear: () => void;
  children?: React.ReactNode;
}) {
  const [tooLong, setTooLong] = useState(false);
  return (
    <section className="panel flex flex-col p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <label className="font-semibold" htmlFor="source">Original text</label>
        <ClearButton description={clearDescription} className="text-action text-muted-foreground hover:bg-hover" onClick={() => {
          setTooLong(false);
          onClear();
        }}>
          Clear
        </ClearButton>
      </div>
      <textarea id="source" className="text-editor" placeholder="Type or paste text here…"
        autoComplete="off" spellCheck={false} autoCapitalize="off" autoCorrect="off"
        value={value} onChange={(event) => {
          const next = event.target.value;
          setTooLong(next.length > inputLimit);
          if (next.length <= inputLimit) onChange(next);
        }} />
      {children}
      {tooLong && (
        <p role="alert" className="mt-3 text-sm text-error">
          Edit rejected. The limit is 200,000 UTF-16 units. Some emoji use two or more. Try a smaller section.
        </p>
      )}
    </section>
  );
}

export function OutputText({ value, hint, summary }: { value: string; hint: string; summary?: React.ReactNode }) {
  const [feedback, setFeedback] = useState<{ text: string; message: string } | null>(null);
  const pending = useRef(0);
  if (feedback && feedback.text !== value) setFeedback(null);

  async function copy() {
    const request = ++pending.current;
    setFeedback(null);
    try {
      await navigator.clipboard.writeText(value);
      if (request === pending.current) setFeedback({ text: value, message: "Output copied." });
    } catch {
      if (request === pending.current) {
        setFeedback({ text: value, message: "Clipboard unavailable. Select the output and copy it manually." });
      }
    }
  }

  return (
    <section className="panel flex flex-col p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <label className="font-semibold" htmlFor="output">Output</label>
        {summary && <div className="min-w-0 flex-1 text-right text-xs text-muted-foreground" role="status">{summary}</div>}
        <button {...controlledButton} className="copy-action"
          onClick={copy} disabled={!value}>
          <Copy size={16} aria-hidden /> Copy
        </button>
      </div>
      <p role="status" className="text-sm text-muted-foreground not-empty:mb-3">
        {feedback?.text === value ? feedback.message : ""}
      </p>
      <textarea id="output" className="text-editor" placeholder={hint} readOnly
        spellCheck={false} value={value} />
    </section>
  );
}
