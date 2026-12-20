"use client";

import { useState } from "react";
import { calculateHours, shift, type OvertimeMode, type ShiftInput } from "@/lib/schedule";
import { earningsEstimate, formatDuration, workHoursCsv, workHoursSummary, type Earnings } from "@/lib/work-hours";
import { minorUnits, moneyOrCode, type Currency } from "@/lib/batch3/invoice-calculation";
import { Copy, download, Panel } from "./workbench";
import { useHoursSession } from "./hours-session";
import { Copy as CopyIcon, Trash2 } from "lucide-react";

type ShiftRow = typeof shift & { task: string; extra?: string; key: number; day: string };
const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const defaults = (): ShiftRow[] => weekdays.map((day, key) => ({ ...shift, unpaid: "60", task: "", day, key }));
type Calculation = { key: string; result: ReturnType<typeof calculateHours>; earnings: Earnings | null; summary: string; csv: string };

export function WorkHours() {
  const { snapshot, publish } = useHoursSession();
  const [rows, setRows] = useState<ShiftRow[]>(() => snapshot ? snapshot.rows.map((row, key) => ({ ...row, task: row.task ?? "", key })) : defaults());
  const [mode, setMode] = useState<OvertimeMode>(snapshot?.result.mode ?? "per-shift");
  const [perShift, setPerShift] = useState(snapshot?.result.mode === "per-shift" ? String(snapshot.result.threshold) : "480");
  const [period, setPeriod] = useState(snapshot?.result.mode === "total-period" ? String(snapshot.result.threshold) : "2400");
  const [rate, setRate] = useState(snapshot?.rate ?? "");
  const [currency, setCurrency] = useState<Currency>(snapshot?.currency ?? "PHP");
  const [multiplier, setMultiplier] = useState(snapshot?.multiplier ?? "1.5");
  const [error, setError] = useState("");
  const threshold = mode === "per-shift" ? perShift : period;
  const inputRows: ShiftInput[] = rows.map(({ task, startDate, endDate, start, end, paid, unpaid, extra }) => ({ task, startDate, endDate, start, end, paid, unpaid, extra }));
  const calculationKey = JSON.stringify([inputRows, mode, threshold, rate, currency, multiplier]);
  const [calculation, setCalculation] = useState<Calculation | undefined>(() => {
    if (!snapshot) return undefined;
    const earnings = earningsEstimate(snapshot.result.total, rate, currency, multiplier);
    return { key: calculationKey, result: snapshot.result, earnings,
      summary: workHoursSummary(rows, snapshot.result, rate, currency, multiplier, earnings),
      csv: workHoursCsv(inputRows, snapshot.result, rate, currency, multiplier) };
  });
  const current = calculation?.key === calculationKey ? calculation : undefined;

  function updateRow(index: number, patch: Partial<ShiftRow>) {
    setRows(before => before.map((row, i) => i === index ? { ...row, ...patch } : row));
  }

  function addRow(row = { ...shift, task: "" }) {
    invalidate();
    setRows(before => {
      const key = Math.max(-1, ...before.map(item => item.key)) + 1;
      return [...before, { ...row, key, day: "" }];
    });
  }

  function duplicateRow(index: number) {
    invalidate();
    setRows(before => {
      const row = before[index];
      const key = Math.max(-1, ...before.map(item => item.key)) + 1;
      return [...before.slice(0, index + 1), { ...row, key }, ...before.slice(index + 1)];
    });
  }

  function calculate() {
    try {
      if (rows.some(row => row.task.length > 200)) throw Error("Task/client labels must be 200 characters or fewer.");
      const result = calculateHours(inputRows, threshold, mode);
      const earnings = earningsEstimate(result.total, rate, currency, multiplier);
      setCalculation({ key: calculationKey, result, earnings,
        summary: workHoursSummary(rows, result, rate, currency, multiplier, earnings),
        csv: workHoursCsv(inputRows, result, rate, currency, multiplier),
      });
      publish({ rows: inputRows.map((row, i) => ({ ...row, day: rows[i].day })), result, rate, currency, multiplier });
      setError("");
    } catch (reason) {
      setCalculation(undefined);
      publish(undefined);
      setError(reason instanceof Error ? reason.message : "Check the shift and earnings inputs.");
    }
  }

  function invalidate() { setCalculation(undefined); publish(undefined); setError(""); }
  return <div onChangeCapture={invalidate}>
    <Panel>
      <h2 className="text-lg font-semibold">Shift entries</h2>
      <small>Local clock time ignores daylight saving changes. Enter both dates for a 24-hour shift. Overlap cannot be checked without dates.</small>
      <div className="fields sm:grid-cols-2">
        <label>Overtime mode
          <select value={mode} onChange={event => setMode(event.target.value as OvertimeMode)}>
            <option value="per-shift">Per shift</option>
            <option value="total-period">Total period (entered group)</option>
          </select>
        </label>
        <label>{mode === "per-shift" ? "Regular threshold per shift (minutes)" : "Regular threshold for entered group (minutes)"}
          <input aria-label="Overtime threshold in minutes" type="number" min="0" max={mode === "per-shift" ? 1440 : 144000} step="1" value={threshold}
            onChange={event => mode === "per-shift" ? setPerShift(event.target.value) : setPeriod(event.target.value)} />
        </label>
      </div>
      {mode === "total-period" && <p className="text-sm text-muted-foreground">The entered group is the calculation period; it is not assumed to be a calendar week. Individual regular/overtime minutes are allocated in entry order.</p>}
      <div className="grid gap-3">
          {!rows.length && <p>No shifts. Add a shift to calculate hours.</p>}
          {rows.map((row, i) => <fieldset key={row.key} className="grid min-w-0 grid-cols-2 items-end gap-3 rounded-lg border p-3 md:grid-cols-4 @3xl:grid-cols-[minmax(110px,1.6fr)_minmax(105px,1fr)_minmax(105px,1fr)_minmax(65px,.65fr)_minmax(65px,.65fr)_minmax(65px,.65fr)_auto]">
            <legend className="px-1 font-semibold">Shift {i + 1}{row.day ? " · " + row.day : ""}</legend>
            <label className="col-span-2 xl:col-span-1">Task/client (optional)
              <input maxLength={200} value={row.task} onChange={event => updateRow(i, { task: event.target.value })} />
            </label>
            <label>Start time<input type="time" value={row.start} onChange={event => updateRow(i, { start: event.target.value })} /></label>
            <label>End time<input type="time" value={row.end} onChange={event => updateRow(i, { end: event.target.value })} /></label>
            <label>Paid break (min)<input type="number" min="0" step="1" value={row.paid} onChange={event => updateRow(i, { paid: event.target.value })} /></label>
            <label>Unpaid break (min)<input type="number" min="0" step="1" value={row.unpaid} onChange={event => updateRow(i, { unpaid: event.target.value })} /></label>
            <label>Overtime (min)<input aria-label="Overtime" type="number" min="0" max="1440" step="1" value={row.extra ?? ""} onChange={event => updateRow(i, { extra: event.target.value })} /></label>
            <div className="flex flex-nowrap items-center gap-1">
              <button type="button" title="Duplicate shift" aria-label={"Duplicate shift " + (i + 1)} disabled={rows.length >= 100} onClick={() => duplicateRow(i)}><CopyIcon size={16}/></button>
              <button type="button" title="Delete shift" aria-label={"Delete shift " + (i + 1)} onClick={() => { invalidate(); setRows(before => before.filter((_, index) => index !== i)); }}><Trash2 size={16}/></button>
            </div>
            <details className="col-span-full"><summary className="cursor-pointer text-sm">Optional dates</summary><div className="fields">
              <label>Start date<input type="date" value={row.startDate} onChange={event => updateRow(i, { startDate: event.target.value })} /></label>
              <label>End date<input type="date" value={row.endDate} onChange={event => updateRow(i, { endDate: event.target.value })} /></label>
            </div></details>
            {current && <div className="col-span-full grid grid-cols-2 gap-2 rounded bg-hover p-3 text-sm sm:grid-cols-4">
              {(["net", "gross", "regular", "overtime"] as const).map(name => <span key={name} className={name === "net" ? "font-bold text-accent" : ""}>{name[0].toUpperCase() + name.slice(1)}: {formatDuration(current.result.rows[i][name])}</span>)}
            </div>}
          </fieldset>)}
      </div>
      <div className="actions">
        <button type="button" disabled={rows.length >= 100} onClick={() => addRow()}>Add shift</button>
      </div>
    </Panel>
    <Panel>
      <h2 className="text-lg font-semibold">Earnings estimate</h2>
      <p className="text-sm text-muted-foreground">Optional estimate from your assumptions. Currency changes denomination only; no exchange rates, taxes or statutory premiums are applied.</p>
      <div className="fields sm:grid-cols-3">
        <label>Hourly rate (optional)
          <input inputMode="decimal" maxLength={12} placeholder="e.g. 150" value={rate} onChange={event => setRate(event.target.value)} />
        </label>
        <label>Currency
          <select value={currency} onChange={event => setCurrency(event.target.value as Currency)}>{Object.keys(minorUnits).map(code => <option key={code}>{code}</option>)}</select>
        </label>
        <label>Overtime multiplier
          <input inputMode="decimal" maxLength={7} value={multiplier} onChange={event => setMultiplier(event.target.value)} />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">Rates allow up to 9,999,999.9999; the multiplier allows 0–20.0000. Both accept up to four decimal places.</p>
      {current?.earnings && <div className="grid gap-3 border-t pt-3 sm:grid-cols-3" aria-label="Estimated earnings results">
        <p>Estimated regular earnings<strong className="mt-1 block">{moneyOrCode(current.earnings.regular, current.earnings.minor, currency)}</strong></p>
        <p>Estimated overtime earnings<strong className="mt-1 block">{moneyOrCode(current.earnings.overtime, current.earnings.minor, currency)}</strong></p>
        <p className="text-lg">Estimated total earnings<strong className="mt-1 block">{moneyOrCode(current.earnings.total, current.earnings.minor, currency)}</strong></p>
      </div>}
      {current && !current.earnings && <p className="border-t pt-3 text-sm text-muted-foreground">Enter an hourly rate to calculate estimated earnings.</p>}
    </Panel>
    <Panel>
      <div className="actions">
        <button type="button" className="primary" disabled={!rows.length} onClick={calculate}>Calculate</button>
        <Copy label="Copy summary" value={current?.summary ?? ""} />
        <button type="button" disabled={!current} onClick={() => current && download("work-hours.csv", current.csv, "text/csv")}>Export CSV</button>
      </div>
      {error && <p role="alert" className="text-error">{error}</p>}
      {current && <div className="rounded-xl border bg-selected p-5" aria-label="Calculation summary">
        <p className="text-sm text-muted-foreground">Total</p>
        <p className="text-4xl font-bold tabular-nums">{Math.floor(current.result.total.net / 60)}h {String(current.result.total.net % 60).padStart(2, "0")}m</p>
        <p>{(current.result.total.net / 60).toFixed(2)} hours in decimal</p>
        {current.earnings && <div className="mt-3 border-t pt-3"><p className="text-sm text-muted-foreground">Earnings</p>
          <p className="text-3xl font-bold text-accent">{moneyOrCode(current.earnings.total, current.earnings.minor, currency)}</p></div>}
      </div>}
    </Panel>
  </div>;
}
