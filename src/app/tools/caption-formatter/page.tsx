"use client";

import { useMemo, useRef, useState, type MouseEvent } from "react";
import { Copy, RotateCcw } from "lucide-react";
import { TextWorkspace } from "@/components/text-workspace";
import { LimitMeter } from "@/components/limit-meter";
import { captionLimit, captionPlatforms, type CaptionPlatform } from "@/lib/platform-limits";
import { applyCaptionStyle, captionTagCounts, formatCaption, presets, removeCaptionFormatting, type CaptionStyle, type Preset } from "@/lib/social";
import { controlledButton } from "@/lib/utils";

const styles: { label: string; style?: CaptionStyle; remove?: boolean }[] = [
  { label: "Bold", style: "bold" }, { label: "Italic", style: "italic" },
  { label: "Bold italic", style: "bold-italic" }, { label: "Monospace", style: "monospace" },
  { label: "Strikethrough", style: "strikethrough" }, { label: "Underline", style: "underline" },
  { label: "Remove formatting", remove: true },
];
const emojis = ["✨", "🔥", "💡", "✅", "📌", "👉", "💬", "❤️", "🙌", "📅", "🎉", "⭐"];
const inputLimit = 200_000;

export default function CaptionFormatter() {
  const [source, setSource] = useState("");
  const [preset, setPreset] = useState<Preset>(presets[0]);
  const [platform, setPlatform] = useState<CaptionPlatform>("Instagram");
  const [customLimit, setCustomLimit] = useState(2200);
  const [status, setStatus] = useState("");
  const [tooLong, setTooLong] = useState(false);
  const editor = useRef<HTMLTextAreaElement>(null);
  const selection = useRef({ start: 0, end: 0 });
  const { output, characters } = useMemo(() => formatCaption(source, preset), [source, preset]);
  const tags = captionTagCounts(output);
  const limit = captionLimit(platform, customLimit)!;

  function retainSelection(event: MouseEvent<HTMLButtonElement>) {
    const field = editor.current;
    if (field) selection.current = { start: field.selectionStart, end: field.selectionEnd };
    event.preventDefault();
  }

  function editSelection(replace: (selected: string) => string, requireSelection = false) {
    const field = editor.current;
    if (!field) return;
    const active = document.activeElement === field;
    const start = active ? field.selectionStart : selection.current.start;
    const end = active ? field.selectionEnd : selection.current.end;
    if (requireSelection && start === end) {
      setStatus("Select text in the caption first.");
      return;
    }
    const selectedText = source.slice(start, end);
    const changed = replace(selectedText);
    const next = source.slice(0, start) + changed + source.slice(end);
    if (next.length > inputLimit) {
      setStatus("This edit exceeds the 200,000 UTF-16 unit input limit.");
      return;
    }
    setSource(next);
    setTooLong(false);
    setStatus("");
    requestAnimationFrame(() => {
      editor.current?.focus();
      editor.current?.setSelectionRange(start, start + changed.length);
      selection.current = { start, end: start + changed.length };
    });
  }

  async function copyCaption() {
    setStatus("");
    try {
      await navigator.clipboard.writeText(output);
      setStatus("Caption copied.");
    } catch {
      setStatus("Clipboard unavailable. Select the full caption and copy it manually.");
    }
  }

  function clear() {
    setSource("");
    setPreset(presets[0]);
    setPlatform("Instagram");
    setCustomLimit(2200);
    setStatus("");
    setTooLong(false);
  }

  return (
    <TextWorkspace id="caption-formatter">
      <section className="panel mb-4 p-4 sm:p-5" aria-label="Caption formatting controls">
        <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Text formatting">
          {styles.map(({ label, style, remove }) => <button {...controlledButton} key={label} type="button"
            className="text-action border border-control bg-background hover:bg-hover"
            onMouseDown={retainSelection}
            onClick={() => editSelection((selected) => remove ? removeCaptionFormatting(selected) : applyCaptionStyle(selected, style!), true)}>
            {label}
          </button>)}
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Insert emoji">
          {emojis.map((emoji) => <button {...controlledButton} key={emoji} type="button" className="emoji-button"
            aria-label={`Insert ${emoji}`} onMouseDown={retainSelection} onClick={() => editSelection(() => emoji)}>{emoji}</button>)}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">Decorative Unicode styling is not native rich text. It may be harder for assistive technology and search, count differently, or render differently across apps.</p>
      </section>

      <section className="panel p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <label className="grid min-w-48 gap-1 text-sm font-medium">Paragraph spacing
            <select className="tool-field" value={preset} onChange={(event) => setPreset(event.target.value as Preset)}>
              {presets.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <button {...controlledButton} className="text-action text-muted-foreground hover:bg-hover" type="button" onClick={clear}>
            <RotateCcw size={16} aria-hidden /> Clear
          </button>
        </div>
        <label className="mb-2 block font-semibold" htmlFor="caption-source">Original text</label>
        <textarea id="caption-source" ref={editor} className="text-editor min-h-64" placeholder="Write your caption. Select text and choose a style."
          autoComplete="off" spellCheck={false} onSelect={(event) => {
            const field = event.currentTarget;
            selection.current = { start: field.selectionStart, end: field.selectionEnd };
          }} onBlur={(event) => {
            const field = event.currentTarget;
            selection.current = { start: field.selectionStart, end: field.selectionEnd };
          }} value={source} onChange={(event) => {
            const next = event.target.value;
            setTooLong(next.length > inputLimit);
            if (next.length <= inputLimit) { setSource(next); setStatus(""); }
          }} />
        {tooLong && <p role="alert" className="mt-2 text-sm text-error">Edit rejected. The limit is 200,000 UTF-16 units. Some emoji use more than one.</p>}
      </section>

      <section className="panel mt-4 p-4 sm:p-5" aria-labelledby="caption-output-title">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 id="caption-output-title" className="text-lg font-semibold">Formatted caption</h2>
          <button {...controlledButton} className="text-action bg-selected text-accent enabled:hover:underline" type="button" onClick={() => void copyCaption()} disabled={!output}>
            <Copy size={16} aria-hidden /> Copy Caption
          </button>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="min-w-0 rounded-xl border bg-background" aria-label="Social post preview">
            <div className="border-b px-4 py-3 text-sm font-semibold">Post preview</div>
            <div className="min-h-40 whitespace-pre-wrap break-words p-4">{output || <span className="text-muted-foreground">Your caption preview appears here.</span>}</div>
          </section>
          <label className="grid min-w-0 gap-2 text-sm font-semibold" htmlFor="caption-output">Output
            <textarea id="caption-output" className="text-editor min-h-40" readOnly value={output} placeholder="Your formatted caption appears here." />
          </label>
        </div>
        <p role="status" aria-live="polite" className="mt-2 min-h-6 text-sm text-muted-foreground">{status}</p>
      </section>

      <section className="panel mt-4 p-4 sm:p-5" aria-label="Caption platform and counts">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(12rem,1fr)_minmax(12rem,1fr)_auto_auto] lg:items-end">
          <div className="grid gap-1 text-sm font-medium"><label htmlFor="caption-platform">Platform</label>
            <select id="caption-platform" className="tool-field" value={platform} onChange={(event) => setPlatform(event.target.value as CaptionPlatform)}>
              {captionPlatforms.map((name) => <option key={name}>{name}</option>)}
            </select>
          </div>
          {platform === "Custom" && <label className="grid gap-1 text-sm font-medium">Custom limit
            <input className="tool-field" type="number" min={1} max={200000} step={1} value={customLimit}
              onChange={(event) => setCustomLimit(Math.max(1, Math.min(200000, Number(event.target.value) || 1)))} />
          </label>}
          <p className="text-sm tabular-nums">Output characters <strong>{characters.toLocaleString()}</strong></p>
          <p className="text-sm">{tags.hashtags} hashtags · {tags.mentions} mentions</p>
        </div>
        <div className="mt-4 max-w-3xl"><LimitMeter item={limit} count={characters} /></div>
      </section>
    </TextWorkspace>
  );
}
