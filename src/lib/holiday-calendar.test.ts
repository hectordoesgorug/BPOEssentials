import { describe, expect, it } from "vitest";
import { calendarMonthDays, holidayCountries } from "./holiday-calendar";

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
});
