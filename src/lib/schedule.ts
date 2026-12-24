import { wall, isoDay, minute } from "./zones";
const day = 86400000;
export function integer(raw: string, min: number, max: number) {
  const value = Number(raw);
  if (!/^[+-]?\d+$/.test(raw) || value < min || value > max) throw Error("Enter a whole number from " + min + " to " + max + ".");
  return value;
}
function date(raw: string, rangeMessage = "Use dates in 1900–2199.") {
  if (!/^(19|20|21)\d\d-\d\d-\d\d$/.test(raw)) throw Error(rangeMessage);
  return wall(raw);
}
export function dates(mode: string, start: string, end: string, amount: string, inclusive: boolean, excluded: number[], raw: string) {
  if (!start) throw Error("Enter a start date.");
  const rangeMessage = "Use dates between 1900 and 2199.";
  const from = date(start, rangeMessage);
  if (mode === "Date Difference" && !end) throw Error("Enter an end date.");
  const entries = raw.split(/[\s,]+/).filter(Boolean);
  if (entries.length > 1000 || excluded.length === 7) throw Error("Use up to 1,000 holidays and leave at least one working day.");
  const holidays = new Set(entries.map(value => date(value, rangeMessage)));
  const work = (n: number) => !holidays.has(n) && !excluded.includes(new Date(n).getUTCDay() || 7);
  let calendar = 0, working = 0, to = from;
  if (mode === "Date Difference") {
    to = date(end, rangeMessage);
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
export type ShiftInput = typeof shift & { task?: string; extra?: string };
export type OvertimeMode = "per-shift" | "total-period";
export type ShiftMinutes = { gross: number; net: number; regular: number; overtime: number };
export type HoursResult = { rows: ShiftMinutes[]; total: ShiftMinutes; threshold: number; mode: OvertimeMode };

export function calculateHours(rows: ShiftInput[], threshold: string, mode: OvertimeMode = "per-shift"): HoursResult {
  const limit = integer(threshold, 0, mode === "per-shift" ? 1440 : 100 * 1440);
  if (!rows.length || rows.length > 100) throw Error("Use 1–100 shifts.");
  const dated: number[][] = [];
  const extras: number[] = [];
  const calculated = rows.map(row => {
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
    const extra = integer(row.extra?.trim() || "0", 0, 1440);
    extras.push(extra);
    const effectiveEnd = b + extra * minute;
    if (effectiveEnd - a > day) throw Error("A shift including additional overtime cannot exceed 24 hours.");
    if (startDate) {
      if (dated.some(([x, y]) => a < y && effectiveEnd > x)) throw Error("Dated shifts overlap.");
      dated.push([a, effectiveEnd]);
    }
    const gross = (b - a) / minute;
    const unpaid = integer(row.unpaid, 0, gross);
    if (integer(row.paid, 0, gross) + unpaid > gross) throw Error("Breaks exceed shift length.");
    const net = gross - unpaid;
    return { gross, net, regular: 0, overtime: 0 };
  });
  let remaining = limit;
  for (const [index, row] of calculated.entries()) {
    const regular = mode === "per-shift" ? Math.min(row.net, limit) : Math.min(row.net, remaining);
    row.regular = regular;
    row.overtime = row.net - regular + extras[index];
    row.gross += extras[index];
    row.net += extras[index];
    if (mode === "total-period") remaining -= regular;
  }
  const total = calculated.reduce((sum, row) => ({
    gross: sum.gross + row.gross, net: sum.net + row.net,
    regular: sum.regular + row.regular, overtime: sum.overtime + row.overtime,
  }), { gross: 0, net: 0, regular: 0, overtime: 0 });
  return { rows: calculated, total, threshold: limit, mode };
}

export function hours(rows: typeof shift[], threshold: string) {
  const result = calculateHours(rows, threshold);
  const format = (values: ShiftMinutes) => Object.entries(values).map(([name, n]) => {
    const label = name === "gross" ? "Gross" : name === "net" ? "Net" : name === "regular" ? "Regular" : "Overtime";
    return label + " " + Math.floor(n / 60) + "h " + n % 60 + "m (" + (n / 60).toFixed(2) + " h)";
  }).join(" · ");
  return [...result.rows.map((row, i) => `Shift ${i + 1}\n${format(row)}`), `Total\n${format(result.total)}`].join("\n\n");
}
