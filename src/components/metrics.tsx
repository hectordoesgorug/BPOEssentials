"use client";
import { useState } from "react";
import { metrics, metric, formula, unit } from "@/lib/metrics";
import { Panel, Calculate } from "./workbench";

export function Metrics() {
  const [i, select] = useState(0), [values, set] = useState<string[]>([]);
  const [name, fields, kinds, meaning] = metrics[i];
  return <Panel>
    <label>Metric
      <select value={i} onChange={e => {
        set([]);
        select(Number(e.target.value));
      }}>
        {metrics.map(([title], index) => <option key={title} value={index}>{title}</option>)}
      </select>
    </label>
    <h2>{name}</h2>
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
        }} />
      </label>)}
    </div>
    <button onClick={() => set([])}>Reset</button>
    <Calculate
      key={JSON.stringify([i, values])}
      run={() => {
        const { result, expression } = metric(i, values);
        return name + ": " + result + " " + unit(i) + "\n" + expression + "\n" + meaning;
      }} />
  </Panel>;
}
