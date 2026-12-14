import { test, expect } from "vitest";
import { metric, metrics } from "./metrics";
const fixtures = [
  ["600 120 180 10", "90.00"], ["600 10", "60.00"], ["120 4", "30.00"], ["180 10", "18.00"],
  ["8 10", "80.00"], ["2 3", "66.67"], ["2 1 5", "-37.50"], ["12 16 20", "75.00"],
  ["1 8", "12.50"], ["0:03:30 10", "21.00"], ["2:00:00 1:00:00", "66.67"], ["35 40", "87.50"],
  ["10 40", "25.00"], ["2.25 5", "45.00"], ["1 1:30:00", "0.67"], ["4 5", "80.00"],
];
metrics.forEach(([name, , kinds], i) => test(name, () => {
  expect(metric(i, fixtures[i][0].split(" ")).result).toBe(fixtures[i][1]);
  expect(() => metric(i, Array(kinds.length).fill("0"))).toThrow();
  expect(() => metric(i, ["-1", "1", "1", "1"])).toThrow();
}));
test("ties, tiny negatives, count and subset boundaries", () => {
  expect(metric(6, ["1", "31", "0"]).result).toBe("3.13");
  expect(metric(6, ["0", "31", "1"]).result).toBe("-3.13");
  expect(metric(6, ["0", "999999", "1"]).result).toBe("0.00");
  expect(metric(15, ["1000000000", "1000000000"]).result).toBe("100.00");
  for (const input of ["1.2", "1000000001", "1000000000", ""]) expect(() => metric(15, [input, "999999999"])).toThrow();
  expect(() => metric(7, ["1", "2", "0"])).toThrow();
  expect(() => metric(13, ["1.222", "2"])).toThrow();
  expect(() => metric(14, ["1", "1:60:00"])).toThrow();
});
