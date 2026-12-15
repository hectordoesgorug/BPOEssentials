"use client";

import { useState } from "react";
import { SourceText, TextWorkspace } from "@/components/text-workspace";
import { countText, topKeywords } from "@/lib/text";
import { platformLimits } from "@/lib/platform-limits";
import { LimitMeter } from "@/components/limit-meter";

function duration(seconds: number) {
  return seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}

export default function Counter() {
  const [text, setText] = useState("");
  const [skipCommon, setSkipCommon] = useState(true);
  const [customLimit, setCustomLimit] = useState(1500);
  const counts = countText(text);
  const keywords = topKeywords(text, skipCommon);
  const stats = [
    ["Words", counts.words],
    ["Characters", counts.characters],
    ["Characters excluding whitespace", counts.nonWhitespace],
    ["Lines", counts.lines],
    ["Sentences (approx.)", counts.sentences],
    ["Paragraphs", counts.paragraphs],
    ["Reading estimate", duration(counts.readingSeconds), "200 words/min"],
    ["Speaking estimate", duration(counts.speakingSeconds), "130 words/min"],
  ];

  return (
    <TextWorkspace id="word-character-counter">
      <div className="text-columns">
        <SourceText value={text} onChange={setText} onClear={() => setText("")} />
        <dl className="panel grid grid-cols-2 gap-x-4 px-5 py-1" aria-label="Live statistics" aria-live="polite">
          {stats.map(([label, value, rate]) => (
            <div key={label} className="border-b py-4 last:border-0 nth-last-2:border-0">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-xl font-semibold text-accent tabular-nums">
                {value}
                {rate && <span className="block text-sm font-normal text-muted-foreground">{rate}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        Characters count Unicode code points. Sentence estimates can split abbreviations and decimals.
      </p>
      <section className="panel mt-6 p-4 sm:p-5" aria-labelledby="platform-limits-title">
        <div className="mb-4">
          <h2 id="platform-limits-title" className="text-lg font-semibold">Platform Limits</h2>
          <p className="mt-1 text-sm text-muted-foreground">Compare the current text with verified limits and clearly labeled drafting guidelines. Platform counting can differ from Unicode code points, especially for URLs, emoji and SMS.</p>
        </div>
        <div className="limit-grid">
          {platformLimits.filter((item) => item.id !== "youtube-description").map((item) => <LimitMeter key={item.id} item={item} count={counts.characters} />)}
        </div>
        <div className="mt-4 grid gap-3 rounded-xl border bg-background p-3 sm:grid-cols-[minmax(10rem,1fr)_minmax(12rem,2fr)] sm:items-start">
          <label className="grid gap-1 text-sm font-medium" htmlFor="custom-character-limit">
            Custom character limit
            <input id="custom-character-limit" className="tool-field" type="number" min={1} max={200000} step={1}
              value={customLimit} onChange={(event) => setCustomLimit(Math.max(1, Math.min(200000, Number(event.target.value) || 1)))} />
          </label>
          <LimitMeter label="Custom limit" item={{ id: "custom", name: "Custom", contentType: "Custom", limit: customLimit, kind: "custom", verifiedOn: "", caveat: "Counts Unicode code points, consistent with this tool." }} count={counts.characters} />
        </div>
      </section>
      <section className="panel mt-4 p-4 sm:p-5" aria-labelledby="top-keywords-title">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="top-keywords-title" className="text-lg font-semibold">Top Keywords</h2>
            <p className="mt-1 text-sm text-muted-foreground">Repeated words, compared without regard to case.</p>
          </div>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" checked={skipCommon} onChange={(event) => setSkipCommon(event.target.checked)} className="size-5 accent-accent" />
            Skip common English words
          </label>
        </div>
        {keywords.length ? <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
          {keywords.map(({ word, count }) => <li key={word} className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2">
            <span className="truncate">{word}</span><span className="shrink-0 text-sm tabular-nums text-muted-foreground">{count} times</span>
          </li>)}
        </ol> : <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">Repeated keywords will appear here.</p>}
      </section>
    </TextWorkspace>
  );
}
