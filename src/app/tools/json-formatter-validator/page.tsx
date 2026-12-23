"use client";

import { useState } from "react";
import { OutputText, SourceText, TextWorkspace } from "@/components/text-workspace";
import { indentation, processJson, type Indent } from "@/lib/json";
import { Segmented } from "@/components/segmented";

export default function JsonFormatter() {
  const [source, setSource] = useState("");
  const [indent, setIndent] = useState<Indent>("Two spaces");
  const [result, setResult] = useState<ReturnType<typeof processJson> | null>(null);

  function edit(text: string) {
    setSource(text);
    setResult(null);
  }

  return (
    <TextWorkspace id="json-formatter-validator">
      <div className="panel mb-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented label="Indentation" options={Object.keys(indentation) as Indent[]} value={indent}
            onChange={value=>{setIndent(value);setResult(null);}}/>
          <div className="ml-auto flex flex-wrap gap-2">
            {(["Format", "Minify", "Validate"] as const).map((action) => (
              <button key={action} className={action === "Format"
                ? "text-action bg-accent text-surface hover:underline"
                : "text-action border border-control hover:bg-hover"}
                onClick={() => setResult(processJson(source, action, indent))}>
                {action}
              </button>
            ))}
          </div>
        </div>
        <p role="status" className={result?.error ? "mt-3 text-sm text-error" : "text-sm text-success not-empty:mt-3"}>
          {result?.message}
        </p>
      </div>
      <div className="text-columns">
        <SourceText clearDescription="Clear JSON and results. Restore two-space indentation." value={source} onChange={edit} onClear={() => {
          edit("");
          setIndent("Two spaces");
        }} />
        <OutputText value={result?.output ?? ""} hint="Select Format or Minify to generate output" />
      </div>
    </TextWorkspace>
  );
}
