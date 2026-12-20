import { test, expect } from "vitest";
import { formatNote, inlineNote } from "./note-markdown";
import { builtins } from "./builtin-templates";
import { empty, fresh, templateTokens, validRecords } from "./records";
import { renderResponse } from "./communication";
import { backup, defaults, importData } from "./preferences";
import { calculateHours, shift } from "./schedule";
import { hoursInvoice } from "./hours-invoice";
import type { HoursSnapshot } from "@/components/hours-session";
import { earningsEstimate } from "./work-hours";

test("note formatting covers lines, selections, literal markup and direct marker editing", () => {
  expect(formatNote("one\ntwo\nthree", 1, 8, "bullets").value).toBe("- one\n- two\nthree");
  expect(formatNote("# one\n## two", 0, 12, "normal").value).toBe("one\ntwo");
  expect(formatNote("one\ntwo", 0, 7, "bold").value).toBe("**one**\n**two**");
  expect(formatNote("**one**", 2, 5, "bold").value).toBe("one");
  expect(inlineNote("***both***")).toEqual([{ text: "both", style: "bold-italic" }]);
  expect(inlineNote('<img src="**x**"> **bold** *italic* ++under++ [link](url)')).toEqual([
    { text: '<img src="**x**">' }, { text: " " }, { text: "bold", style: "bold" },
    { text: " " }, { text: "italic", style: "italic" }, { text: " " },
    { text: "under", style: "underline" }, { text: " [link](url)" }
  ]);
});

test("template bank and optional subjects retain identifiers and validate together", () => {
  expect(builtins).toHaveLength(39);
  expect(new Set(builtins.map(t => t.id)).size).toBe(39);
  expect(builtins.filter(t => /^\d$/.test(t.id))).toHaveLength(5);
  for (const t of builtins) expect(() => templateTokens(t.body, t.subject)).not.toThrow();
  expect(templateTokens("Hi {{name}}", "{{name}} {{topic}}")).toEqual(["name", "topic"]);
  expect(renderResponse("\\{{literal\\}} {{name}}", { name: "<script>" }).preview).toBe("{{literal}} <script>");
  expect(renderResponse("{{name}}", {}).missing).toBe(true);
  const data = empty();
  data.templates = [{ ...fresh(), revision: 1, title: "Test", category: "Email", body: "Hi {{name}}", subject: "{{name}} update" }];
  expect(validRecords(data, true)).toBe(true);
  const restored = importData(JSON.stringify(backup(defaults(), data)));
  expect(restored.records.templates[0].subject).toBe("{{name}} update");
  data.templates[0].subject = "{{broken";
  expect(validRecords(data, true)).toBe(false);
  data.templates[0].subject = "x".repeat(201);
  expect(validRecords(data, true)).toBe(false);
  data.templates[0].subject = undefined;
  expect(validRecords(data, true)).toBe(true);
  expect(() => templateTokens(Array.from({ length: 50 }, (_, i) => "{{a" + i + "}}").join(""), "{{extra}}")).toThrow();
});

test("hour imports retain undated shifts and overtime and disclose rounded amounts", () => {
  const rows = [
    { ...shift, unpaid: "60", day: "Monday", task: "Support" },
    { ...shift, unpaid: "60", day: "Tuesday", task: "Review" }
  ];
  const result = calculateHours(rows, "480", "total-period");
  const snapshot: HoursSnapshot = { rows, result, rate: "12", currency: "USD", multiplier: "1.5" };
  const total = hoursInvoice(snapshot, "total", "12", "USD");
  expect(total.lines.map(l => [l.quantity, l.unitPrice])).toEqual([["8.0000", "12.0000"], ["6.0000", "18.0000"]]);
  expect(total.total).toBe(20400n);
  const daily = hoursInvoice(snapshot, "day", "12", "USD");
  expect(daily.lines.map(l => l.description)).toEqual(["Monday · Support · Regular hours", "Tuesday · Review · Regular hours", "Tuesday · Review · Overtime hours"]);
  expect(daily.total).toBe(earningsEstimate(result.total, "12", "USD", "1.5")?.total);
  const dated = hoursInvoice({...snapshot, rows:rows.map(row=>({...row,startDate:"2026-01-05",endDate:"2026-01-05"}))}, "day", "12", "USD");
  expect(dated.lines[0].description).toContain("Monday");
  expect(dated.lines[0].description).toContain("2026-01-05");
  expect(hoursInvoice({ ...snapshot, multiplier: "1" }, "total", "12", "USD").lines).toEqual([
    { description: "Services · Hours", quantity: "14.0000", unitPrice: "12.0000" }
  ]);
  expect(() => hoursInvoice(snapshot, "day", "", "USD")).toThrow();
  const tiny = { ...snapshot, rows: [{ ...rows[0], unpaid: "479" }],
    result: calculateHours([{ ...rows[0], unpaid: "479" }], "480", "per-shift") };
  expect(hoursInvoice(tiny, "total", "1000", "USD").total).toBe(1670n);
  expect(earningsEstimate(tiny.result.total, "1000", "USD", "1.5")?.total).toBe(1667n);
});
