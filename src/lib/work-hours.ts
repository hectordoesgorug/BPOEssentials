import { minorUnits, moneyOrCode, roundDivide, type Currency } from "./batch3/invoice-calculation";
import type { HoursResult, ShiftInput, ShiftMinutes } from "./schedule";

const scale = 10_000n;

function decimal(raw: string, field: string, wholeDigits: number, max: bigint) {
  if (raw.length > wholeDigits + 5 || !new RegExp(`^\\d{1,${wholeDigits}}(?:\\.\\d{1,4})?$`).test(raw)) {
    throw Error(`${field} must be a nonnegative decimal with up to four decimal places.`);
  }
  const [whole, fraction = ""] = raw.split(".");
  if (whole.length > wholeDigits) throw Error(`${field} exceeds the allowed limit.`);
  const value = BigInt(whole) * scale + BigInt(fraction.padEnd(4, "0"));
  if (value > max) throw Error(`${field} exceeds the allowed limit.`);
  return value;
}

export type Earnings = { regular: bigint; overtime: bigint; total: bigint; currency: Currency; minor: number };

export function earningsEstimate(total: ShiftMinutes, rateRaw: string, currency: Currency, multiplierRaw: string): Earnings | null {
  if (!Object.hasOwn(minorUnits, currency)) throw Error("Choose a supported currency.");
  const multiplier = decimal(multiplierRaw, "Overtime multiplier", 2, 200_000n);
  if (!rateRaw.trim()) return null;
  const rate = decimal(rateRaw, "Hourly rate", 7, 99_999_999_999n);
  const minor = minorUnits[currency];
  const factor = 10n ** BigInt(minor);
  const denominator = 60n * scale;
  const regularNumerator = BigInt(total.regular) * rate * factor;
  const overtimeNumerator = BigInt(total.overtime) * rate * multiplier * factor;
  const regular = roundDivide(regularNumerator, denominator);
  const overtime = roundDivide(overtimeNumerator, denominator * scale);
  const combined = roundDivide(regularNumerator * scale + overtimeNumerator, denominator * scale);
  return { regular, overtime, total: combined, currency, minor };
}

export function formatDuration(minutes: number) {
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m (${(minutes / 60).toFixed(2)} h)`;
}

function csvCell(value: string, protectFormula = false) {
  const safe = protectFormula && /^[\s]*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function workHoursCsv(rows: ShiftInput[], result: HoursResult, rateRaw: string, currency: Currency, multiplierRaw: string) {
  const header = ["Entry", "Task/client", "Start date", "End date", "Start time", "End time", "Paid break (minutes)", "Unpaid break (minutes)",
    "Additional overtime (minutes)", "Gross (minutes)", "Net (minutes)", "Regular (minutes)", "Overtime (minutes)", "Overtime mode", "Threshold (minutes)", "Hourly rate", "Currency", "Overtime multiplier",
    "Regular earnings", "Overtime earnings", "Total earnings"];
  const line = (name: string, label: string, input: Partial<ShiftInput>, value: ShiftMinutes) => {
    const earnings = earningsEstimate(value, rateRaw, currency, multiplierRaw);
    return [name, label, input.startDate ?? "", input.endDate ?? "", input.start ?? "", input.end ?? "", input.paid ?? "", input.unpaid ?? "",
      input.extra || "0", String(value.gross), String(value.net), String(value.regular), String(value.overtime), result.mode, String(result.threshold), rateRaw, currency, multiplierRaw,
      earnings ? moneyOrCode(earnings.regular, earnings.minor, currency) : "",
      earnings ? moneyOrCode(earnings.overtime, earnings.minor, currency) : "",
      earnings ? moneyOrCode(earnings.total, earnings.minor, currency) : ""];
  };
  const lines = [header, ...rows.map((row, index) => line(`Shift ${index + 1}`, row.task ?? "", row, result.rows[index])),
    line("Total", `Entered group (${rows.length} shifts)`, {}, result.total)];
  return lines.map((cells, rowIndex) => cells.map((cell, i) => csvCell(String(cell), rowIndex > 0 && i === 1)).join(",")).join("\r\n") + "\r\n";
}

export function workHoursSummary(rows: ShiftInput[], result: HoursResult, rateRaw: string, currency: Currency, multiplierRaw: string, earnings: Earnings | null) {
  const entries = rows.map((row, i) => {
    const minutes = result.rows[i];
    return [`Shift ${i + 1}${row.task?.trim() ? ` · ${row.task.trim()}` : ""}: ${row.startDate || "Undated"} ${row.start}–${row.endDate || ""} ${row.end} · Paid break ${row.paid} min · Unpaid break ${row.unpaid} min · Additional overtime ${row.extra || "0"} min`,
      `Gross ${formatDuration(minutes.gross)} · Net ${formatDuration(minutes.net)} · Regular ${formatDuration(minutes.regular)} · Overtime ${formatDuration(minutes.overtime)}`].join("\n");
  });
  const threshold = result.mode === "per-shift" ? `${result.threshold} minutes per shift` : `${result.threshold} minutes for the entered group of shifts`;
  const summary = [`Mode: ${result.mode === "per-shift" ? "Per shift" : "Total period"} · Threshold: ${threshold}`,
    ...entries, `TOTAL — entered group of ${rows.length} shifts`,
    `Gross ${formatDuration(result.total.gross)} · Net ${formatDuration(result.total.net)} · Regular ${formatDuration(result.total.regular)} · Overtime ${formatDuration(result.total.overtime)}`];
  if (earnings) summary.push(`Estimated earnings (${currency}, rate ${rateRaw}/hour, overtime ×${multiplierRaw}): Regular ${moneyOrCode(earnings.regular, earnings.minor, currency)} · Overtime ${moneyOrCode(earnings.overtime, earnings.minor, currency)} · Total ${moneyOrCode(earnings.total, earnings.minor, currency)}`);
  return summary.join("\n\n");
}
