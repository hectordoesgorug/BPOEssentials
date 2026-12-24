"use client";
import { ClearButton } from "@/components/clear-button";

import { useState } from "react";
import { dates } from "@/lib/schedule";
import { Calculate, Days, Panel } from "./workbench";
import { usePreferences } from "./preferences";
import { Segmented } from "./segmented";

export { WorkHours } from "./work-hours-calculator";

export function DateCalculator() {
  const { state, save, snapshot } = usePreferences();
  const excluded = state.workingDays.excludedWeekdays;
  const [mode, choose] = useState("Date Difference");
  const [start, from] = useState(""), [end, to] = useState(""), [amount, count] = useState("1");
  const [inclusive, include] = useState(false), [holidays, exclude] = useState("");
  return <Panel>
    <div className="flex flex-wrap items-end gap-2">
      <Segmented separate label="Mode" value={mode} options={["Date Difference", "Calendar Days", "Working Days"]}
        labels={{"Calendar Days":"Add/Subtract Calendar Days","Working Days":"Add/Subtract Working Days"}} onChange={choose}/>
      <ClearButton className="ml-auto" description={"Clear dates and holidays. Keep the mode and excluded weekdays."} onClick={() => {
        from("");
        to("");
        count("1");
        exclude("");
        include(false);
      }}>Clear inputs</ClearButton>
    </div>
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
    <Calculate
      key={JSON.stringify([mode, start, end, amount, inclusive, excluded, holidays])}
      run={() => {
        const v = dates(mode, start, end, amount, inclusive, excluded, holidays);
        return "Result: " + v.result + " · Calendar days: " + v.calendar + " (" + Math.floor(v.calendar / 7) + " weeks, " + v.calendar % 7 + " days) · Working days: " + v.working;
      }} render={value => {
        const [dateLabel, calendarLabel, workingLabel] = value.split(" · ");
        const date = dateLabel.replace("Result: ", "");
        return <div className="grid gap-3 rounded-xl border border-accent/30 bg-selected p-4 sm:grid-cols-3 sm:p-5">
          <div><h3 className="text-sm font-medium text-muted-foreground">{mode === "Date Difference" ? "End Date" : "Output Date"}</h3><p className="mt-1 text-2xl font-bold tabular-nums">{date}</p></div>
          <div><h3 className="text-sm font-medium text-muted-foreground">Calendar Days</h3><p className="mt-1 text-xl font-semibold tabular-nums">{calendarLabel.replace("Calendar days: ", "")}</p></div>
          <div><h3 className="text-sm font-medium text-muted-foreground">Working Days</h3><p className="mt-1 text-xl font-semibold tabular-nums">{workingLabel.replace("Working days: ", "")}</p></div>
        </div>;
      }} />
  </Panel>;
}
