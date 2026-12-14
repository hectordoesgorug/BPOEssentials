import { wall, isoDay, minute } from "./zones";
const day = 86400000;
export function integer(raw: string, min: number, max: number) {
  const value = Number(raw);
  if (!/^[+-]?\d+$/.test(raw) || value < min || value > max) throw Error("Enter a whole number from " + min + " to " + max + ".");
  return value;
}
function date(raw: string) {
  if (!/^(19|20|21)\d\d-\d\d-\d\d$/.test(raw)) throw Error("Use dates in 1900–2199.");
  return wall(raw);
}
export function dates(mode: string, start: string, end: string, amount: string, inclusive: boolean, excluded: number[], raw: string) {
  const from = date(start);
  const entries = raw.split(/[\s,]+/).filter(Boolean);
  if (entries.length > 1000 || excluded.length === 7) throw Error("Use up to 1,000 holidays and leave at least one working day.");
  const holidays = new Set(entries.map(date));
  const work = (n: number) => !holidays.has(n) && !excluded.includes(new Date(n).getUTCDay() || 7);
  let calendar = 0, working = 0, to = from;
  if (mode === "Date Difference") {
    to = date(end);
    if (to < from) throw Error("End date cannot precede the start.");
    calendar = (to - from) / day + Number(inclusive);
    for (let i = 0; i < calendar; i++) working += Number(work(from + i * day));
  } else {
    const n = integer(amount, -100000, 100000);
    while ((mode === "Calendar Days" ? calendar : working) < Math.abs(n)) {
      to += Math.sign(n) * day;
      if (to < Date.UTC(1900, 0, 1) || to >= Date.UTC(2200, 0, 1)) throw Error("Result outside 1900–2199.");
      calendar++;
      working += Number(work(to));
    }
  }
  return { result: isoDay(to), calendar, working };
}
export const shift = { startDate: "", endDate: "", start: "09:00", end: "17:00", paid: "0", unpaid: "0" };
export function hours(rows: typeof shift[], threshold: string) {
  const limit = integer(threshold, 0, 1440);
  if (!rows.length || rows.length > 100) throw Error("Use 1–100 shifts.");
  const dated: number[][] = [];
  const totals = [0, 0, 0, 0];
  const summary = rows.map(row => {
    const { startDate, endDate, start, end } = row;
    if (!!startDate !== !!endDate) throw Error("Enter both dates or neither.");
    if (startDate) {
      date(startDate);
      date(endDate);
    }
    const a = wall(startDate || "2000-01-01", start);
    let b = wall(endDate || "2000-01-01", end);
    if (!startDate && b < a) b += day;
    if (b <= a || b - a > day) throw Error("Use a positive shift up to 24 hours. Enter both dates for 24 hours.");
    if (startDate) {
      if (dated.some(([x, y]) => a < y && b > x)) throw Error("Dated shifts overlap.");
      dated.push([a, b]);
    }
    const gross = (b - a) / minute;
    const unpaid = integer(row.unpaid, 0, gross);
    if (integer(row.paid, 0, gross) + unpaid > gross) throw Error("Breaks exceed shift length.");
    const net = gross - unpaid;
    const values = [gross, net, Math.min(net, limit), Math.max(0, net - limit)];
    values.forEach((v, j) => totals[j] += v);
    return values;
  });
  return [...summary, totals].map((values, i) => (i === rows.length ? "Total" : "Shift " + (i + 1)) + "\n" +
    values.map((n, j) => ["Gross", "Net", "Regular", "Overtime"][j] + " " + Math.floor(n / 60) + "h " + n % 60 + "m (" + (n / 60).toFixed(2) + " h)").join(" · ")).join("\n\n");
}
