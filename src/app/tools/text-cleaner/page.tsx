"use client";

import { useState } from "react";
import { controlledButton } from "@/lib/utils";
import { Eraser } from "lucide-react";
import { OutputText, SourceText, TextWorkspace } from "@/components/text-workspace";
import { cleanText, defaultCleaning } from "@/lib/text";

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
  const [result, setResult] = useState<string | null>(null);

  function clear() {
    setSource("");
    setOptions(defaultCleaning);
    setResult(null);
  }

  return (
    <TextWorkspace id="text-cleaner">
      <div className="panel mb-5 p-4 sm:p-5">
        <fieldset className="min-w-0">
          <legend className="mb-2 font-semibold">Cleaning options</legend>
          <div className="grid gap-x-5 sm:grid-cols-2 xl:grid-cols-3">
            {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
              <label key={key} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" className="size-4 shrink-0 accent-accent"
                  checked={options[key]} onChange={(event) => {
                    setOptions({ ...options, [key]: event.target.checked });
                    setResult(null);
                  }} />
                {labels[key]}
              </label>
            ))}
            <button {...controlledButton} className="text-action mt-3 w-full bg-accent text-surface enabled:hover:underline sm:mt-0 sm:w-auto sm:justify-self-start"
              onClick={() => setResult(cleanText(source, options))} disabled={!source}>
              <Eraser size={18} aria-hidden /> Clean Text
            </button>
          </div>
        </fieldset>
      </div>
      <div className="text-columns">
        <SourceText value={source} onClear={clear} onChange={(text) => {
          setSource(text);
          setResult(null);
        }} />
        <OutputText value={result ?? ""} hint={result === null ? "Select Clean Text to update the output" : "No text remains"} />
      </div>
    </TextWorkspace>
  );
}
