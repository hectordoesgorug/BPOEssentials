import { moneyOrCode, minorUnits, type Currency } from "../batch3/invoice-calculation";

export type Contact = { id: string; converted: boolean; cents: bigint; notes: string; time: number };
export function trackerName(date = new Date()) {
  const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][date.getMonth()];
  return "Conversion Tracker " + String(date.getDate()).padStart(2, "0") + "-" + month + "-" + date.getFullYear();
}
export function cents(value: string): bigint {
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(value)) throw Error("Enter an amount with up to two decimal places.");
  const [whole, fraction = ""] = value.split(".");
  const result = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  if (result <= 0n) throw Error("Enter a positive amount.");
  return result;
}
export function quota(rate: string, count: string, amount: string) {
  if (rate && (!/^\d{1,3}(?:\.\d{1,2})?$/.test(rate) || Number(rate) > 100)) throw Error("Rate must be between 0 and 100%.");
  if (count && (!/^\d{1,9}$/.test(count) || Number(count) < 1)) throw Error("Count must be a positive integer.");
  return { rate: rate ? Number(rate) : undefined, count: count ? Number(count) : undefined, amount: amount ? cents(amount) : undefined };
}
export function salesTotals(entries: Contact[]) {
  const converted = entries.filter(e => e.converted);
  return { contacts: entries.length, count: converted.length, rate: entries.length ? converted.length / entries.length * 100 : 0,
    amount: converted.reduce((sum, e) => sum + e.cents, 0n) };
}
export function amountText(n: bigint, currency: Currency) {
  return currency + " " + moneyOrCode(n, 2);
}
export const currencies = Object.keys(minorUnits) as Currency[];
export function safeCell(value: string) {
  // eslint-disable-next-line no-control-regex
  const safe = /^[\s\u0000-\u001f]*[=+\-@]/u.test(value) ? "'" + value : value;
  return '"' + safe.replace(/"/g, '""') + '"';
}
export function contactExport(entries: Contact[], currency: Currency, summary: string[], delimiter: string) {
  const rows = [["Status", "Timestamp", "Amount", "Currency", "Notes"], ...entries.map(e => [
    e.converted ? "Yes" : "No", new Date(e.time).toISOString(), moneyOrCode(e.cents, 2), currency, e.notes
  ]), [], ["Summary"], ...summary.map(s => [s])];
  return rows.map(row => row.map(safeCell).join(delimiter)).join("\r\n");
}

export type Metric = { id: number; name: string; passed: boolean; na: boolean; feedback: string };
export type Category = { id: number; name: string; weight: string; metrics: Metric[] };
export type Critical = { id: number; name: string; checked: boolean };
export function scoreAudit(categories: Category[], critical: Critical[], manual: boolean) {
  const validWeights = categories.length > 0 && categories.every(c => /^\d{1,3}(?:\.\d{1,2})?$/.test(c.weight) && Number(c.weight) > 0 && Number(c.weight) <= 100);
  const weight = validWeights ? categories.reduce((s, c) => s + Math.round(Number(c.weight) * 100), 0) : 0;
  const valid = validWeights && weight === 10000 && categories.every(c => c.name.trim() && c.metrics.length && c.metrics.every(m => m.name.trim()));
  const subscores = categories.map(c => {
    const applicable = c.metrics.filter(m => !m.na);
    const passed = applicable.filter(m => m.passed).length;
    const performance = applicable.length ? passed / applicable.length : undefined;
    return { id: c.id, applicable: applicable.length, passed, performance,
      weighted: performance === undefined ? undefined : performance * Number(c.weight) };
  });
  const denominator = subscores.reduce((s, c, i) => s + (c.applicable ? Number(categories[i].weight) : 0), 0);
  const raw = valid && denominator > 0 ? 100 * subscores.reduce((s, c) => s + (c.weighted ?? 0), 0) / denominator : undefined;
  const failed = manual || critical.some(c => c.checked);
  return { valid, weight: weight / 100, subscores, raw, failed, effective: failed ? 0 : raw };
}
