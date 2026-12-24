"use client";
import { ClearButton } from "@/components/clear-button";

import { useState } from "react";
import { metrics, metric, formula, unit } from "@/lib/metrics";
import { Panel, Copy, attempt } from "./workbench";

export function Metrics() {
  return <div className="grid items-start gap-3 md:grid-cols-2">{metrics.map(([name], i) => <MetricCard key={name} i={i}/>)}</div>;
}

function MetricCard({ i }: { i: number }) {
  const [values, set] = useState<string[]>([]);
  const [result, setResult] = useState<{ value?: { result: string; expression: string }; error: string }>();
  const [name, fields, kinds, meaning] = metrics[i];
  return <details className="panel rounded-xl p-4">
    <summary className="cursor-pointer font-semibold">{name}</summary>
    <Panel className="mb-0 mt-3">
    <p>{meaning}</p>
    <p className="summary">{formula(i)}</p>
    <small>Use one channel, population and reporting period. Count each contact once. Employer eligibility and timing rules can differ.
      {kinds.includes("t") && " Enter durations as whole seconds or H:MM:SS. The formula uses seconds."}
    </small>
    <div className="fields items-end">
      {fields.split("|").map((label, j) => <label key={label}>{label} (
        {kinds[j] === "t" ? "duration" : kinds[j] === "p" ? "points" : "count"})
        <input value={values[j] ?? ""} onChange={e => {
          const next = values.slice();
          next[j] = e.target.value;
          set(next);
          setResult(undefined);
        }} />
      </label>)}
    </div>
    <div className="actions">
      <button className="primary" onClick={() => setResult(attempt(() => metric(i, values)))}>Calculate</button>
      <ClearButton description={"Clear calculation inputs and results."} onClick={() => { set([]); setResult(undefined); }}>Clear calculation</ClearButton>
      {result?.value && <Copy label="Copy summary" value={name + ": " + result.value.result + " " + unit(i) + "\n" + result.value.expression + "\n" + meaning}/>}
    </div>
    {result?.error && <p role="alert">{result.error}</p>}
    {result?.value && <output className="summary grid gap-2">
      <strong className="text-3xl">{result.value.result} <span className="text-base">{unit(i)}</span></strong>
      <span>{result.value.expression}</span><span>{meaning}</span>
    </output>}
    </Panel>
  </details>;
}
