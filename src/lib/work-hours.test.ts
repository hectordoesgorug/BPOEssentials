import { expect, test } from "vitest";
import { calculateHours, shift } from "./schedule";
import { earningsEstimate, formatDuration, workHoursCsv, workHoursSummary, sequenceWeekdays } from "./work-hours";

test("weekday sequencing wraps without changing dates or shift values", () => {
  const rows = Array.from({length:5}, (_, i) => ({day:"Monday",startDate:"2026-01-05",task:String(i)}));
  const next = sequenceWeekdays(rows,-2);
  expect(next.map(row=>row.day)).toEqual(["Saturday","Sunday","Monday","Tuesday","Wednesday"]);
  expect(next.map(row=>[row.startDate,row.task])).toEqual(rows.map(row=>[row.startDate,row.task]));
});

const entry = { ...shift };
const shifts = (count: number, start = "09:00", end = "18:00") => Array.from({ length: count }, () => ({ ...entry, start, end }));

test("shift minutes include paid breaks, subtract unpaid breaks and handle overnight and dated 24-hour shifts", () => {
  const result = calculateHours([{ ...entry, start: "22:00", end: "07:00", paid: "15", unpaid: "30" }], "480");
  expect(result.rows[0]).toEqual({ gross: 540, net: 510, regular: 480, overtime: 30 });
  expect(formatDuration(510)).toBe("8h 30m (8.50 h)");
  const fullDay = calculateHours([{ ...entry, startDate: "2026-01-01", endDate: "2026-01-02", start: "00:00", end: "00:00" }], "1440");
  expect(fullDay.total.gross).toBe(1440);
});

test("rejects invalid dates, overlap, excess duration, breaks and thresholds", () => {
  expect(() => calculateHours([{ ...entry, startDate: "2026-01-02", endDate: "2026-01-01" }], "480")).toThrow();
  expect(() => calculateHours([{ ...entry, startDate: "2026-01-01", endDate: "2026-01-02", start: "00:00", end: "00:01" }], "480")).toThrow(/24 hours/);
  expect(() => calculateHours([{ ...entry, startDate: "2026-02-30", endDate: "2026-03-01" }], "480")).toThrow();
  const dated = { ...entry, startDate: "2026-01-01", endDate: "2026-01-01", start: "09:00", end: "17:00" };
  expect(() => calculateHours([dated, { ...dated }], "480")).toThrow(/overlap/i);
  expect(() => calculateHours([{ ...entry, paid: "300", unpaid: "300" }], "480")).toThrow(/breaks exceed/i);
  expect(() => calculateHours([entry], "480.5")).toThrow();
  expect(() => calculateHours([entry], "1441")).toThrow();
  expect(() => calculateHours(shifts(101), "480")).toThrow(/1–100/);
});

test("per-shift mode keeps its eight-hour default behavior and totals exact minutes", () => {
  const result = calculateHours([{ ...entry, start: "22:00", end: "07:00", unpaid: "30" }, { ...entry, start: "09:00", end: "13:00" }], "480", "per-shift");
  expect(result.total).toEqual({ gross: 780, net: 750, regular: 720, overtime: 30 });
  const exact = calculateHours([{ ...entry, start: "09:00", end: "17:00" }], "480");
  expect(exact.total).toEqual({ gross: 480, net: 480, regular: 480, overtime: 0 });
});

test("total-period threshold applies to the entered group and allocates overtime by entry order", () => {
  const fiveNineHourShifts = shifts(5);
  const result = calculateHours(fiveNineHourShifts, "2400", "total-period");
  expect(result.total).toEqual({ gross: 2700, net: 2700, regular: 2400, overtime: 300 });
  expect(result.rows.map(row => [row.regular, row.overtime])).toEqual([[540, 0], [540, 0], [540, 0], [540, 0], [240, 300]]);
  const perShift = calculateHours(fiveNineHourShifts, "480", "per-shift");
  expect(perShift.total.regular).toBe(2400);
  expect(perShift.total.overtime).toBe(300);
  const twoFiveHour = shifts(2, "09:00", "14:00");
  expect(calculateHours(twoFiveHour, "480", "per-shift").total.overtime).toBe(0);
  expect(calculateHours(twoFiveHour, "480", "total-period").total).toEqual({ gross: 600, net: 600, regular: 480, overtime: 120 });
  expect(() => calculateHours(twoFiveHour, "144001", "total-period")).toThrow();
});

test("earnings use exact scaled arithmetic and currency-specific rounding", () => {
  const hours = calculateHours(shifts(5), "2400", "total-period");
  const estimate = earningsEstimate(hours.total, "150", "PHP", "1.5");
  expect(estimate).toMatchObject({ regular: 600000n, overtime: 112500n, total: 712500n, currency: "PHP", minor: 2 });
  expect(earningsEstimate({ gross: 60, net: 60, regular: 60, overtime: 0 }, "1.5", "JPY", "1.5")?.regular).toBe(2n);
  expect(earningsEstimate({ gross: 60, net: 60, regular: 60, overtime: 0 }, "1", "KWD", "1")?.regular).toBe(1000n);
  const fractional = earningsEstimate({ gross: 120, net: 120, regular: 60, overtime: 60 }, "150.125", "USD", "1.5");
  expect(fractional).toMatchObject({ regular: 15013n, overtime: 22519n, total: 37531n });
  expect(earningsEstimate(hours.total, "", "PHP", "1.5")).toBeNull();
  expect(() => earningsEstimate(hours.total, "10000000", "PHP", "1.5")).toThrow();
  expect(() => earningsEstimate(hours.total, "1e4", "PHP", "1.5")).toThrow();
  expect(() => earningsEstimate(hours.total, "1", "PHP", "20.0001")).toThrow();
  expect(() => earningsEstimate(hours.total, "1", "XXX" as never, "1.5")).toThrow();
});

test("summary and CSV include row details, totals, estimates and safe escaped labels", () => {
  const rows = [{ ...entry, task: '=HYPERLINK("a,b", "x")\r\ncontinued', unpaid: "30" }];
  const result = calculateHours(rows, "480");
  const estimate = earningsEstimate(result.total, "150", "USD", "1.5");
  const summary = workHoursSummary(rows, result, "150", "USD", "1.5", estimate);
  expect(summary).toBe("Shift 1: 09:00–17:00, 7h 30m\nTotal: 7h 30m (7.50 hours)\nAmount: USD 1125.00");
  const csv = workHoursCsv(rows, result, "150", "USD", "1.5");
  expect(csv).toContain("\r\n");
  expect(csv).toContain(`"'=HYPERLINK(""a,b"", ""x"")\r\ncontinued"`);
  expect(csv).toContain("\"Total\"");
  expect(csv).toContain("\"USD 1125.00\"");
  expect(workHoursCsv(rows, result, "", "JPY", "1.5")).toContain("\"JPY\"");
});
