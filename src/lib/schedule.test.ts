import { expect, test } from "vitest";
import { dates, hours, shift } from "./schedule";
import { calendar, instants, local, period, relativeOffset, timetable, wall } from "./zones";

test.each([true, false])("DST gap, fold, skipped date and quarter offset (native %s)", native => {
  const zone = "America/New_York";
  expect(instants("2026-03-08", "02:30", zone, native)).toEqual([]);
  expect(instants("2026-11-01", "01:30", zone, native)).toEqual([wall("2026-11-01", "05:30"), wall("2026-11-01", "06:30")]);
  expect(instants("2011-12-30", "12:00", "Pacific/Apia", native)).toEqual([]);
  expect(instants("2026-01-01", "00:00", "Asia/Kathmandu", native)).toEqual([wall("2025-12-31", "18:15")]);
  expect(instants("2026-04-05", "01:45", "Australia/Lord_Howe", native)).toHaveLength(2);
});
const work = { location: "city:new-york", days: [7], start: "00:00", end: "04:00" };
test("World Clock fixed weekday hours include 9 AM and exclude 5 PM", () => {
  const fixed = { location: "", days: [1, 2, 3, 4, 5], start: "09:00", end: "17:00" };
  expect(period(fixed, { weekday: 1, time: "08:59", offset: 0, date: "" })).toBe("Off");
  expect(period(fixed, { weekday: 1, time: "09:00", offset: 0, date: "" })).toBe("Work");
  expect(period(fixed, { weekday: 1, time: "16:59", offset: 0, date: "" })).toBe("Work");
  expect(period(fixed, { weekday: 1, time: "17:00", offset: 0, date: "" })).toBe("Off");
  expect(period(fixed, { weekday: 6, time: "10:00", offset: 0, date: "" })).toBe("Off");
});
test("full elapsed windows across a gap and a fold", () => {
  const spring = timetable("2026-03-08", [work], 30, 120);
  expect(spring).toHaveLength(46);
  expect(spring[2].fits).toBe(true);
  expect(spring[3].fits).toBe(false);
  expect(timetable("2026-11-01", [work], 60, 300)).toHaveLength(25);
  expect(period({ ...work, start: "22:00", end: "06:00" }, { weekday: 1, time: "05:59", offset: 0, date: "" })).toBe("Work");
  const overnight = { ...work, days: [1], start: "22:00", end: "06:00" };
  expect(period(overnight, { weekday: 2, time: "05:59", offset: 0, date: "" })).toBe("Work");
  expect(period(overnight, { weekday: 2, time: "06:00", offset: 0, date: "" })).toBe("Sleep");
  expect(period({ ...work, start: "09:00", end: "17:00" }, { weekday: 7, time: "09:00", offset: 0, date: "" })).toBe("Work");
  expect(period({ ...work, start: "09:00", end: "17:00" }, { weekday: 7, time: "17:00", offset: 0, date: "" })).toBe("Off");
  expect(() => timetable("2011-12-30", [{ ...work, location: "zone:Pacific/Apia" }], 30, 30)).toThrow();
});
test("relative clock offsets use actual offset differences including fractional zones", () => {
  expect(relativeOffset(0)).toBe("Same time zone offset as you");
  expect(relativeOffset(780)).toBe("13 hours ahead of you");
  expect(relativeOffset(-330)).toBe("5 hours 30 minutes behind you");
  expect(relativeOffset(45)).toBe("45 minutes ahead of you");
  expect(relativeOffset(-30)).toBe("30 minutes behind you");
});
test("local offsets remain whole minutes when live clock instants include seconds", () => {
  const instant = wall("2026-12-13", "12:30") + 40_000;
  expect(local(instant, "Australia/Sydney").offset).toBe(660);
  expect(local(instant, "UTC").offset).toBe(0);
});
test("calendar text escaping and UTF-8 folding", () => {
  const event = calendar(wall("2026-03-08", "06:30"), 120, "a,b;c\\d\nX:" + "界".repeat(90));
  expect(event).toContain("DTEND:20260308T083000Z");
  expect(event).toContain("a\\,b\\;c\\\\d\\nX:");
  expect(event.split("\r\n").every(s => Buffer.byteLength(s) <= 75)).toBe(true);
  expect(event).not.toEqual(calendar(wall("2026-03-08", "06:30"), 120, "a,b;c\\d\nX:" + "界".repeat(90)));
});
test("shift paid time, threshold, dates and overlap", () => {
  const night = { ...shift, start: "22:00", end: "07:00", paid: "15", unpaid: "30" };
  expect(hours([night, { ...shift, end: "13:00" }], "480")).toContain("Net 12h 30m (12.50 h) · Regular 12h 0m (12.00 h) · Overtime 0h 30m");
  expect(() => hours([{ ...night, paid: "530" }], "480")).toThrow();
  expect(() => hours([{ ...shift, end: shift.start }], "480")).toThrow();
  const full = { ...shift, startDate: "2026-01-01", endDate: "2026-01-02", end: shift.start };
  expect(hours([full], "480")).toContain("Gross 24h");
  expect(() => hours([full, full], "480")).toThrow();
});
test("calendar arithmetic and exclusions", () => {
  expect(dates("Date Difference", "2026-01-02", "2026-01-03", "", false, [6, 7], "").working).toBe(1);
  expect(dates("Date Difference", "2024-02-28", "2024-03-01", "", true, [], "").calendar).toBe(3);
  expect(dates("Working Days", "2026-01-05", "", "-1", false, [6, 7], "2026-01-02,2026-01-02,2026-01-03").result).toBe("2026-01-01");
  expect(() => dates("Calendar Days", "2199-12-31", "", "1", false, [], "")).toThrow();
  expect(() => dates("Date Difference", "2026-01-05", "2026-01-04", "", false, [], "")).toThrow();
});
