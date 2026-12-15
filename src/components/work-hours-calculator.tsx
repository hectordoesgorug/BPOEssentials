"use client";

import { useState } from "react";
import { calculateHours, shift, type OvertimeMode, type ShiftInput } from "@/lib/schedule";
import { earningsEstimate, formatDuration, workHoursCsv, workHoursSummary, type Earnings } from "@/lib/work-hours";
import { minorUnits, moneyOrCode, type Currency } from "@/lib/batch3/invoice-calculation";
import { Copy, download, Panel } from "./workbench";

type ShiftRow = typeof shift & { task: string; key: number };
type Calculation = { key: string; result: ReturnType<typeof calculateHours>; earnings: Earnings | null; summary: string; csv: string };

export function WorkHours() {
  const [rows, setRows] = useState<ShiftRow[]>([{ ...shift, task: "", key: 0 }]);
  const [mode, setMode] = useState<OvertimeMode>("per-shift");
  const [perShift, setPerShift] = useState("480");
  const [period, setPeriod] = useState("2400");
  const [rate, setRate] = useState("");
  const [currency, setCurrency] = useState<Currency>("PHP");
  const [multiplier, setMultiplier] = useState("1.5");
  const [error, setError] = useState("");
  const [calculation, setCalculation] = useState<Calculation>();
  const threshold = mode === "per-shift" ? perShift : period;
  const inputRows: ShiftInput[] = rows.map(({ task, startDate, endDate, start, end, paid, unpaid }) => ({ task, startDate, endDate, start, end, paid, unpaid }));
  const calculationKey = JSON.stringify([inputRows, mode, threshold, rate, currency, multiplier]);
  const current = calculation?.key === calculationKey ? calculation : undefined;

  function updateRow(index: number, patch: Partial<ShiftRow>) {
    setRows(before => before.map((row, i) => i === index ? { ...row, ...patch } : row));
  }

  function addRow(row = { ...shift, task: "" }) {
    setRows(before => {
      const key = Math.max(-1, ...before.map(item => item.key)) + 1;
      return [...before, { ...row, key }];
    });
  }

  function duplicateRow(index: number) {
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
        summary: workHoursSummary(inputRows, result, rate, currency, multiplier, earnings),
        csv: workHoursCsv(inputRows, result, rate, currency, multiplier),
      });
      setError("");
    } catch (reason) {
      setCalculation(undefined);
      setError(reason instanceof Error ? reason.message : "Check the shift and earnings inputs.");
    }
  }

  function reset() {
    setRows(before => [{ ...shift, task: "", key: Math.max(-1, ...before.map(row => row.key)) + 1 }]);
    setMode("per-shift");
    setPerShift("480");
    setPeriod("2400");
    setRate("");
    setCurrency("PHP");
    setMultiplier("1.5");
    setCalculation(undefined);
    setError("");
  }

  return <>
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
      <div role="table" aria-label="Timesheet shifts" className="min-w-0">
        <div role="row" className="hidden grid-cols-10 gap-2 border-b pb-2 text-sm font-semibold lg:grid">
          <span role="columnheader" className="col-span-2">Task/client</span>
          <span role="columnheader">Start date</span><span role="columnheader">Start</span>
          <span role="columnheader">End date</span><span role="columnheader">End</span>
          <span role="columnheader">Paid break</span><span role="columnheader">Unpaid break</span>
          <span role="columnheader" className="col-span-2">Row actions</span>
        </div>
        <div role="rowgroup" className="grid gap-3">
          {rows.map((row, i) => <fieldset role="row" key={row.key} className="grid min-w-0 grid-cols-2 gap-3 rounded-lg border p-3 lg:grid-cols-10 lg:rounded-none lg:border-x-0 lg:border-b-0 lg:border-t">
            <legend className="px-1">Shift {i + 1}</legend>
            <label role="cell" className="col-span-2 lg:col-span-2">Task/client (optional)
              <input maxLength={200} value={row.task} onChange={event => updateRow(i, { task: event.target.value })} />
            </label>
            <label role="cell">Start date (optional)<input type="date" value={row.startDate} onChange={event => updateRow(i, { startDate: event.target.value })} /></label>
            <label role="cell">Start time<input type="time" value={row.start} onChange={event => updateRow(i, { start: event.target.value })} /></label>
            <label role="cell">End date (optional)<input type="date" value={row.endDate} onChange={event => updateRow(i, { endDate: event.target.value })} /></label>
            <label role="cell">End time<input type="time" value={row.end} onChange={event => updateRow(i, { end: event.target.value })} /></label>
            <label role="cell">Paid break (min)<input type="number" min="0" step="1" value={row.paid} onChange={event => updateRow(i, { paid: event.target.value })} /></label>
            <label role="cell">Unpaid break (min)<input type="number" min="0" step="1" value={row.unpaid} onChange={event => updateRow(i, { unpaid: event.target.value })} /></label>
            <div role="cell" className="col-span-2 flex flex-wrap items-end gap-2 lg:col-span-2">
              <button type="button" onClick={() => duplicateRow(i)}>Duplicate</button>
              <button type="button" disabled={rows.length === 1} onClick={() => setRows(before => before.filter((_, index) => index !== i))}>Remove</button>
            </div>
            {current && <div role="cell" className="col-span-2 grid grid-cols-2 gap-2 rounded bg-hover p-3 text-sm sm:grid-cols-4 lg:col-span-10">
              {(["gross", "net", "regular", "overtime"] as const).map(name => <span key={name}>{name[0].toUpperCase() + name.slice(1)}: {formatDuration(current.result.rows[i][name])}</span>)}
            </div>}
          </fieldset>)}
        </div>
      </div>
      <div className="actions">
        <button type="button" disabled={rows.length >= 100} onClick={() => addRow()}>Add shift</button>
        <button type="button" onClick={reset}>Reset</button>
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
        <button type="button" className="primary" onClick={calculate}>Calculate</button>
        <Copy label="Copy summary" value={current?.summary ?? ""} />
        <button type="button" disabled={!current} onClick={() => current && download("work-hours.csv", current.csv, "text/csv")}>Export CSV</button>
      </div>
      {error && <p role="alert" className="text-error">{error}</p>}
      {current && <output className="summary block" aria-label="Calculation summary">{current.summary}</output>}
    </Panel>
  </>;
}
