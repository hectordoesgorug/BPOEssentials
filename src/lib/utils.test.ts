import { expect, test } from "vitest";
import { cn } from "./utils";

test("component overrides replace conflicting classes and preserve responsive styles", () => {
  expect(cn("px-4 sm:px-6", { hidden: false }, "px-2")).toBe("sm:px-6 px-2");
});
