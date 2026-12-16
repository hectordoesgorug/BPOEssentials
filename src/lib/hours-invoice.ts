import type { HoursSnapshot } from "@/components/hours-session";
import { invoiceTotals, roundDivide, type Currency, type InvoiceLine } from "./batch3/invoice-calculation";

const scaled = (value: string) => {
  if (!/^\d+(?:\.\d{1,4})?$/.test(value) || value.length > 15) throw Error("Enter a valid rate with up to four decimal places.");
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole) * 10000n + BigInt(fraction.padEnd(4, "0"));
};
const decimal = (n: bigint) => (n / 10000n).toString() + "." + (n % 10000n).toString().padStart(4, "0");
const quantity = (minutes: number) => decimal(roundDivide(BigInt(minutes) * 10000n, 60n));

export function hoursInvoice(snapshot: HoursSnapshot, mode: "total" | "day", rate: string, currency: Currency) {
  const base = scaled(rate);
  const overtime = roundDivide(base * scaled(snapshot.multiplier), 10000n);
  const groups: { label: string; regular: number; overtime: number }[] = [];
  if (mode === "total") groups.push({ label: "Services", ...snapshot.result.total });
  else snapshot.rows.forEach((row, i) => {
    const minutes = snapshot.result.rows[i];
    const label = [row.startDate || row.day || "Shift " + (i + 1), row.task?.trim()].filter(Boolean).join(" · ");
    const existing = row.startDate ? groups.find(group => group.label === label) : undefined;
    if (existing) { existing.regular += minutes.regular; existing.overtime += minutes.overtime; }
    else groups.push({ label, regular: minutes.regular, overtime: minutes.overtime });
  });
  const lines: InvoiceLine[] = [];
  for (const group of groups) {
    if (base === overtime && group.regular + group.overtime) {
      lines.push({ description: group.label + " · Hours", quantity: quantity(group.regular + group.overtime), unitPrice: decimal(base) });
      continue;
    }
    if (group.regular) lines.push({ description: group.label + " · Regular hours", quantity: quantity(group.regular), unitPrice: decimal(base) });
    if (group.overtime) lines.push({ description: group.label + " · Overtime hours", quantity: quantity(group.overtime), unitPrice: decimal(overtime) });
  }
  if (!lines.length) throw Error("There are no billable hours to import.");
  if (lines.length > 100) throw Error("This import exceeds the 100-line limit.");
  return { lines, total: invoiceTotals({ currency, items: lines }).subtotal };
}
