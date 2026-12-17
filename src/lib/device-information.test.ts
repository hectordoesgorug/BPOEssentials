import { expect, test } from "vitest";
import { browserIdentity, formatBytes, operatingSystem, reportText } from "./device-information";

test("browser reports recognize common reduced agents without inferring hardware", () => {
  expect(browserIdentity("Mozilla Chrome/120.0 Safari/537.36 Edg/120.2")).toBe("Edge 120.2");
  expect(browserIdentity("Mozilla Version/17.1 Safari/605.1")).toBe("Safari 17.1");
  expect(browserIdentity("unknown")).toBe("Unavailable");
  expect(operatingSystem("Linux Android 15")).toBe("Android");
  expect(operatingSystem("Macintosh Mobile", "MacIntel")).toBe("iOS / iPadOS");
  expect(operatingSystem("X11 CrOS")).toBe("ChromeOS");
  expect(operatingSystem("unknown")).toBe("Unavailable");
});

test("report formatting handles unavailable estimates and preserves labels", () => {
  expect(formatBytes()).toBe("Unavailable");
  expect(formatBytes(-1)).toBe("Unavailable");
  expect(formatBytes(1024 ** 2)).toBe("1.0 MiB");
  expect(reportText([{ title: "System", entries: [["Memory (approximate)", "Unavailable"]] }]))
    .toBe("System\nMemory (approximate): Unavailable");
});
