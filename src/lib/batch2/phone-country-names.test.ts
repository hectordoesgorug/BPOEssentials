import { expect, test } from "vitest";
import { countries, countryName, countryOptions } from "./phone";

test("bundled English labels cover every supported country exactly once", () => {
  expect(countryOptions.map(option => option.code).sort()).toEqual([...countries].sort());
  expect(countryOptions.every(option => option.name.trim() && countryName(option.code) === option.name)).toBe(true);
});
