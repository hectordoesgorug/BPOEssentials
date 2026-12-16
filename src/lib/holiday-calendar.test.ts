import { describe, expect, it } from "vitest";
import { calendarMonthDays, getHolidayCoverage, getMonthHolidays, holidayCountries, holidaySources, holidays, validateHolidayData } from "./holiday-calendar";

describe("holiday calendar interface data", () => {
  it("lists the approved country set with stable identifiers", () => {
    expect(holidayCountries.map(({ code }) => code)).toEqual(["PH", "US", "GB", "CA", "AU", "NZ", "SG", "IN", "JP", "DE", "FR", "AE"]);
  });

  it("creates a Monday-first date-only grid for leap February", () => {
    const cells = calendarMonthDays(2024, 1);
    const dates = cells.filter((cell) => cell !== null);
    expect(cells).toHaveLength(35);
    expect(dates).toHaveLength(29);
    expect(dates[0]).toEqual({ day: 1, date: "2024-02-01" });
    expect(dates.at(-1)).toEqual({ day: 29, date: "2024-02-29" });
    expect(cells[3]).toEqual(dates[0]);
  });

  it("rejects malformed month inputs", () => {
    expect(() => calendarMonthDays(2024, 12)).toThrow(RangeError);
    expect(() => calendarMonthDays(99, 0)).toThrow(RangeError);
  });

  it("provides 2026 and 2027 coverage for every approved country without overstating gaps", () => {
    expect(validateHolidayData()).toEqual([]);
    expect(holidayCountries).toHaveLength(12);
    expect(holidayCountries.every(({ code }) => [2026, 2027].every((year) => getHolidayCoverage(code, year)))).toBe(true);
    expect(getHolidayCoverage("IN", 2026)?.status).toBe("unavailable");
    expect(getHolidayCoverage("PH", 2026)?.status).toBe("verified");
    expect(getHolidayCoverage("PH", 2027)?.status).toBe("partial");
    expect(getHolidayCoverage("US", 2026)?.status).toBe("verified");
    expect(getMonthHolidays("PH", 2026, 2).some(({ name }) => name === "Eid'l Fitr")).toBe(true);
    expect(getMonthHolidays("PH", 2026, 4).some(({ name }) => name === "Eid'l Adha")).toBe(true);
    expect(getMonthHolidays("SG", 2026, 5).find(({ name }) => name === "Vesak Day replacement")?.observedFor).toBe("2026-05-31");
    expect(getMonthHolidays("JP", 2026, 4).find(({ name }) => name.includes("substitute"))?.observedFor).toBe("2026-05-03");
    expect(getMonthHolidays("US", 2026, 6).find(({ name, observed }) => name === "Independence Day" && observed)?.observedFor).toBe("2026-07-04");
    expect(getMonthHolidays("CA", 2026, 4).some(({ name, date }) => name === "Victoria Day" && date === "2026-05-18")).toBe(true);
    expect(getMonthHolidays("NZ", 2026, 6).some(({ name, date }) => name === "Matariki" && date === "2026-07-10")).toBe(true);
    expect(getMonthHolidays("DE", 2027, 9).some(({ name, date }) => name === "German Unity Day" && date === "2027-10-03")).toBe(true);
    expect(getMonthHolidays("FR", 2027, 2).some(({ name, date }) => name === "Easter Monday" && date === "2027-03-29")).toBe(true);
  });

  it("sorts holiday entries and allows distinct events on the same date", () => {
    const entries = getMonthHolidays("JP", 2026, 4);
    expect(entries.map(({ date }) => date)).toEqual([...entries.map(({ date }) => date)].sort());
    const source = holidays.find(({ country }) => country === "JP")!;
    const extra = { ...source, id: "distinct-event-same-date", name: "Another event", date: "2026-01-01" };
    expect(validateHolidayData({ holidays: [...holidays, extra], holidayCoverage: coverageRows(), holidaySources })).toEqual([]);
  });

  it("rejects malformed dates, duplicate identifiers, unsupported country/year pairs and missing sources", () => {
    const base = { holidays, holidayCoverage: coverageRows(), holidaySources };
    const holiday = holidays[0];
    expect(validateHolidayData({ ...base, holidays: [{ ...holiday, id: "invalid-date", date: "2026-02-30" }] })).toContain("Invalid Gregorian date: invalid-date");
    expect(validateHolidayData({ ...base, holidays: [holiday, holiday] }).some((error) => error.startsWith("Duplicate holiday identifier:"))).toBe(true);
    expect(validateHolidayData({ ...base, holidays: [{ ...holiday, id: "missing-source", sourceId: "missing" }] }).some((error) => error.includes("Incomplete or unreferenced"))).toBe(true);
    expect(validateHolidayData({ ...base, holidays: [{ ...holiday, id: "missing-year", date: "2028-01-01" }] }).some((error) => error.includes("no available country/year coverage"))).toBe(true);
    expect(validateHolidayData({ ...base, holidays: [{ ...holiday, id: "invalid-observed", observed: true, observedFor: "2026-02-30" }] })).toContain("Invalid observed-date reference: invalid-observed");
    expect(validateHolidayData({ ...base, holidaySources: [{ ...holidaySources[0], url: "http://example.com" }] })).toContain("Holiday sources must have unique identifiers, complete attribution and HTTPS URLs.");
  });
});

function coverageRows() {
  return holidayCountries.flatMap(({ code }) => [2026, 2027].map((year) => getHolidayCoverage(code, year)!));
}
