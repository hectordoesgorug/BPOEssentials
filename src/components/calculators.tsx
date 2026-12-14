"use client";
import { useState } from "react";
import { dates, hours, shift } from "@/lib/schedule";
import { Calculate, Days, Panel } from "./workbench";
import { usePreferences } from "./preferences";

export function WorkHours() {
  const [rows, set] = useState([shift]);
  const [limit, threshold] = useState("480");
  return <Panel>
    <h2>Shifts</h2>
    <small>Local clock time ignores daylight saving changes. Enter both dates for a 24-hour shift. Overlap cannot be checked without dates.</small>
    <label>Regular minutes per shift (480 = 8 hours)
      <input type="number" min="0" max="1440" value={limit} onChange={e => threshold(e.target.value)} />
    </label>
    {rows.map((row, i) => <fieldset key={i} className="grid gap-3 border-t pt-3">
      <legend>Shift {i + 1}</legend>
      <div className="fields">
        {(Object.keys(row) as (keyof typeof shift)[]).map((k, j) => <label key={k}>
          {["Start date (optional)", "End date (optional)", "Start time", "End time", "Paid break (min)", "Unpaid break (min)"][j]}
          <input
            type={j < 2 ? "date" : j < 4 ? "time" : "number"}
            value={row[k]}
            onChange={e => set(rows.map((v, n) => n === i ? { ...row, [k]: e.target.value } : v))} />
        </label>)}
      </div>
      {rows.length > 1 && <button onClick={() => set(rows.filter((_, n) => i !== n))}>Remove shift {i + 1}</button>}
    </fieldset>)}
    <div className="actions">
      <button disabled={rows.length >= 100} onClick={() => set([...rows, shift])}>Add shift</button>
      <button onClick={() => {
        set([shift]);
        threshold("480");
      }}>Reset</button>
    </div>
    <Calculate key={JSON.stringify([rows, limit])} run={() => hours(rows, limit)} />
  </Panel>;
}

export function DateCalculator() {
  const { state, save, snapshot } = usePreferences();
  const excluded = state.workingDays.excludedWeekdays;
  const [mode, choose] = useState("Date Difference");
  const [start, from] = useState(""), [end, to] = useState(""), [amount, count] = useState("1");
  const [inclusive, include] = useState(false), [holidays, exclude] = useState("");
  return <Panel>
    <label>Mode
      <select value={mode} onChange={e => choose(e.target.value)}>
        <option>Date Difference</option>
        <option value="Calendar Days">Add/Subtract Calendar Days</option>
        <option value="Working Days">Add/Subtract Working Days</option>
      </select>
    </label>
    <div className="fields">
      <label>Start date<input type="date" value={start} onChange={e => from(e.target.value)} /></label>
      {mode === "Date Difference" ? <label>End date<input type="date" value={end} onChange={e => to(e.target.value)} /></label> :
        <label>Days (negative to subtract)
          <input type="number" value={amount} onChange={e => count(e.target.value)} />
        </label>}
    </div>
    {mode === "Date Difference" ? <label className="check">
      <input type="checkbox" checked={inclusive} onChange={e => include(e.target.checked)} />Include end date (start included)</label> : <small>The starting date is day zero.</small>}
    <fieldset disabled={!snapshot}>
      <legend>Excluded weekdays</legend>
      <Days
        days={excluded}
        change={next => void save({ action: "settings", change: s => ({ ...s, workingDays: { excludedWeekdays: next } }) })} />
    </fieldset>
    <label>Holidays (YYYY-MM-DD, one per line)
      <textarea value={holidays} onChange={e => exclude(e.target.value)} />
    </label>
    <button onClick={() => {
      from("");
      to("");
      count("1");
      exclude("");
      include(false);
    }}>Clear inputs</button>
    <Calculate
      key={JSON.stringify([mode, start, end, amount, inclusive, excluded, holidays])}
      run={() => {
        const v = dates(mode, start, end, amount, inclusive, excluded, holidays);
        return "Result: " + v.result + " · Calendar days: " + v.calendar + " (" + Math.floor(v.calendar / 7) + " weeks, " + v.calendar % 7 + " days) · Working days: " + v.working;
      }} />
  </Panel>;
}
