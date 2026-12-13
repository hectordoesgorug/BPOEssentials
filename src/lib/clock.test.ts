import { expect, test } from "vitest";
import { cities, clockFormatter, clockReading } from "./clock";

const winter = "2026-12-13T12:30:00Z";
function read(id: string, iso = winter, format: "12h" | "24h" = "24h") {
  const city = cities.find((item) => item.id === id)!;
  return clockReading(clockFormatter(city.zone)!, new Date(iso), format);
}

test("all thirty catalog zones work and invalid zones have a fallback", () => {
  expect(cities).toHaveLength(30);
  expect(new Set(cities.map(({ id }) => id)).size).toBe(30);
  for (const { id } of cities) expect(read(id).offset).toMatch(/^UTC[+-]\d\d:\d\d$/);
  expect(clockFormatter("Invalid/Zone")).toBeNull();
});

test.each([
  ["manila", "20:30:00", "+08:00"], ["new-york", "07:30:00", "-05:00"],
  ["london", "12:30:00", "+00:00"], ["sydney", "23:30:00", "+11:00"],
  ["mumbai", "18:00:00", "+05:30"], ["kathmandu", "18:15:00", "+05:45"],
])("%s shows its own offset and date", (id, time, offset) => {
  expect(read(id)).toMatchObject({ time, offset: "UTC" + offset, date: "Sun, Dec 13, 2026" });
});

test("summer offsets reflect each hemisphere", () => {
  const summer = "2026-07-01T01:00:00Z";
  expect(read("new-york", summer)).toMatchObject({ offset: "UTC-04:00", date: "Tue, Jun 30, 2026" });
  expect(read("sydney", summer).offset).toBe("UTC+10:00");
  expect(read("london", summer).offset).toBe("UTC+01:00");
});

test("midnight rolls forward and noon uses PM", () => {
  const midnight = "2026-12-31T16:00:00Z";
  expect(read("manila", midnight)).toMatchObject({ time: "00:00:00", date: "Fri, Jan 1, 2027" });
  expect(read("manila", midnight, "12h").time).toBe("12:00:00 AM");
  expect(read("manila", "2026-12-13T04:00:00Z", "12h").time).toBe("12:00:00 PM");
});

test.each([["05:59:59", false], ["06:00:00", true], ["17:59:59", true], ["18:00:00", false]] as const)(
  "daylight convention at %s", (time, day) => {
    expect(read("london", `2026-12-13T${time}Z`).day).toBe(day);
  },
);
