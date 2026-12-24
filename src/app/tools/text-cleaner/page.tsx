"use client";

import { useMemo, useState } from "react";
import { OutputText, SourceText, TextWorkspace } from "@/components/text-workspace";
import { cleanText, cleaningReductions, defaultCleaning } from "@/lib/text";

const labels = {
  trim: "Trim each line",
  collapse: "Collapse repeated spaces and tabs",
  blank: "Remove blank lines",
  duplicates: "Remove duplicate lines",
  join: "Remove line breaks",
  removeEmoji: "Remove emojis",
  removeMarkers: "Remove bullets and numbering",
  removeHidden: "Remove hidden formatting characters",
};

export default function TextCleaner() {
  const [source, setSource] = useState("");
  const [options, setOptions] = useState(defaultCleaning);
  const result = useMemo(() => cleanText(source, options), [source, options]);
  const removed = useMemo(() => cleaningReductions(source, result), [source, result]);

  function clear() {
    setSource("");
    setOptions(defaultCleaning);
  }

  return <TextWorkspace id="text-cleaner">
    <div className="panel mb-5 p-4 sm:p-5">
      <fieldset className="min-w-0">
        <legend className="mb-2 font-semibold">Cleaning options</legend>
        <div className="grid gap-x-5 sm:grid-cols-2 xl:grid-cols-3">
          {(Object.keys(labels) as (keyof typeof labels)[]).map(key =>
            <label key={key} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" className="size-4 shrink-0 accent-accent"
                checked={options[key]} onChange={event => setOptions({ ...options, [key]: event.target.checked })} />
              {labels[key]}
            </label>)}
        </div>
      </fieldset>
    </div>
    <div className="text-columns">
      <SourceText clearDescription="Clear source text and restore cleaning options." value={source} onClear={clear} onChange={setSource} />
      <OutputText value={result} hint="No text remains"
        summary={"Removed: " + removed.characters + " characters | " + removed.spaces + " spaces | " + removed.lines + " lines"} />
    </div>
  </TextWorkspace>;
}
