"use client";

import { useState } from "react";
import { SourceText, TextWorkspace } from "@/components/text-workspace";
import { countText } from "@/lib/text";

function duration(seconds: number) {
  return seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}

export default function Counter() {
  const [text, setText] = useState("");
  const counts = countText(text);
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
    </TextWorkspace>
  );
}
