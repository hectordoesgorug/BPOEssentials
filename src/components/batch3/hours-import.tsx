"use client";
import { useState } from "react";
import { useHoursSession } from "../hours-session";
import { hoursInvoice } from "@/lib/hours-invoice";
import { minorUnits, moneyOrCode, type Currency, type InvoiceLine } from "@/lib/batch3/invoice-calculation";
import { earningsEstimate } from "@/lib/work-hours";

export function HoursImport({ currency, items, accept }: { currency: Currency; items: InvoiceLine[]; accept: (items: InvoiceLine[]) => void }) {
  const { snapshot } = useHoursSession();
  const [mode, setMode] = useState<"total" | "day">();
  const [rate, setRate] = useState("");
  const [resolved, setResolved] = useState(false);
  const [replace, setReplace] = useState(false);
  const mismatch = !!snapshot && snapshot.currency !== currency;
  let proposal: ReturnType<typeof hoursInvoice> | undefined, error = "";
  if (snapshot && mode && rate && (!mismatch || resolved)) {
    try { proposal = hoursInvoice(snapshot, mode, rate, currency); }
    catch (e) { error = e instanceof Error ? e.message : "Check the import."; }
  }
  const populated = items.length !== 1 || !!items[0].description.trim() || items[0].quantity !== "1" || items[0].unitPrice !== "0";
  const count = (proposal?.lines.length ?? 0) + (populated && !replace ? items.length : 0);
  const original = snapshot?.rate && !mismatch && snapshot.rate === rate
    ? earningsEstimate(snapshot.result.total, snapshot.rate, currency, snapshot.multiplier) : undefined;
  const choose = (next: "total" | "day") => {
    setMode(next); setRate(mismatch ? "" : snapshot?.rate ?? ""); setResolved(false); setReplace(false);
  };
  return <section className="grid gap-3 rounded-lg border p-3">
    <h3 className="font-semibold">From Work Hours Calculator</h3>
    {!snapshot ? <p>Calculate valid work hours in this tab to enable import.</p> : <>
      <div className="actions">
        <button onClick={() => choose("total")}>Total hours</button>
        <button onClick={() => choose("day")}>One line per day</button>
      </div>
      {mode && <>
        {mismatch && <label className="flex items-center gap-2"><input type="checkbox" checked={resolved} onChange={e => setResolved(e.target.checked)}/>
          Use a new rate in {currency}. The source uses {snapshot.currency}; no conversion is applied.</label>}
        <label>Hourly rate in {currency}<input inputMode="decimal" maxLength={14} value={rate} onChange={e => setRate(e.target.value)}/></label>
        {error && <p role="alert">{error}</p>}
        {proposal && <>
          <ul>{proposal.lines.map((line, i) => <li key={i}>{line.description} · {line.quantity} h × {line.unitPrice}</li>)}</ul>
          <p>Imported subtotal {moneyOrCode(proposal.total, minorUnits[currency], currency)}</p>
          {original && proposal.total !== original.total && <p role="status">Quantity, rate or line rounding differs from the Work Hours earnings estimate by {moneyOrCode(proposal.total > original.total ? proposal.total - original.total : original.total - proposal.total, minorUnits[currency], currency)}.</p>}
          {populated && <label>Existing items<select value={replace ? "replace" : "append"} onChange={e => setReplace(e.target.value === "replace")}>
            <option value="append">Append imported items</option><option value="replace">Replace existing items</option>
          </select></label>}
          {count > 100 && <p role="alert">This would exceed the 100-line limit.</p>}
          <button disabled={count > 100} onClick={() => { accept(populated && !replace ? [...items, ...proposal!.lines] : proposal!.lines); setMode(undefined); }}>Confirm import</button>
        </>}
      </>}
    </>}
  </section>;
}
