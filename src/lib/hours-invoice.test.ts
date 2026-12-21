import { expect, test } from "vitest";
import { calculateHours, shift } from "./schedule";
import { hoursInvoice } from "./hours-invoice";
import { invoiceTotals } from "./batch3/invoice-calculation";
import type { HoursSnapshot } from "@/components/hours-session";

function snapshot(minutes: number, overtime: number, multiplier = "1.5"): HoursSnapshot {
  const rows = [{ ...shift, day: "Monday" }];
  const result = calculateHours(rows, "480");
  result.total = { gross: minutes + overtime, net: minutes + overtime, regular: minutes, overtime };
  result.rows = [result.total];
  return { rows, result, rate: "5", currency: "USD", multiplier };
}

test("imports actual two-decimal values and totals for both modes", () => {
  const source = snapshot(420, 0);
  for (const mode of ["total", "day"] as const) {
    const imported = hoursInvoice(source, mode, "5", "USD");
    expect(imported.lines[0]).toMatchObject({ quantity: "7.00", unitPrice: "5.00" });
    expect(imported.total).toBe(3500n);
    expect(invoiceTotals({ currency: "USD", items: imported.lines }).subtotal).toBe(3500n);
  }
});

test("rounds minutes and rates independently without double rounding overtime", () => {
  const imported = hoursInvoice(snapshot(1, 3, "1.0001"), "total", "1.0049", "USD");
  expect(imported.lines.map(({ quantity, unitPrice }) => [quantity, unitPrice]))
    .toEqual([["0.02", "1.00"], ["0.05", "1.01"]]);
  expect(hoursInvoice(snapshot(60, 0), "day", "1.005", "USD").lines[0].unitPrice).toBe("1.01");
  expect(() => hoursInvoice(snapshot(0, 0), "total", "5", "USD")).toThrow(/no billable/);
  expect(() => hoursInvoice(snapshot(60, 0), "total", "-1", "USD")).toThrow();
});

test("groups equal-rate dated shifts before rounding", () => {
  const source = snapshot(1, 0, "1");
  source.rows = [0, 1].map(() => ({ ...shift, day: "Monday", startDate: "2026-01-05" }));
  source.result.rows = [source.result.total, source.result.total];
  const imported = hoursInvoice(source, "day", "5.5555", "USD");
  expect(imported.lines).toHaveLength(1);
  expect(imported.lines[0]).toMatchObject({ quantity: "0.03", unitPrice: "5.56" });
});

test("keeps distinct rates when four-decimal rounding would hide a cent boundary", () => {
  const imported = hoursInvoice(snapshot(60, 60, "0.9999"), "total", "0.005", "USD");
  expect(imported.lines.map(line => line.unitPrice)).toEqual(["0.01", "0.00"]);
});
