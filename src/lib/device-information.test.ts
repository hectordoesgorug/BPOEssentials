import { expect, test, vi } from "vitest";
import { browserIdentity, formatBytes, graphicsRenderer, operatingSystem, reportText } from "./device-information";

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

test("graphics reporting prefers the unmasked renderer and releases the context", () => {
  const loseContext = vi.fn();
  const gl = {
    RENDERER: 1,
    getExtension: vi.fn((name: string) => name === "WEBGL_debug_renderer_info"
      ? { UNMASKED_RENDERER_WEBGL: 2 } : { loseContext }),
    getParameter: vi.fn((parameter: number) => parameter === 2 ? "Specific GPU" : "Standard GPU"),
  };
  expect(graphicsRenderer(gl as unknown as WebGLRenderingContext)).toBe("Specific GPU");
  expect(gl.getParameter).toHaveBeenCalledWith(2);
  expect(loseContext).toHaveBeenCalledOnce();
});

test("graphics reporting falls back when debug access is restricted and handles unavailable APIs", () => {
  const loseContext = vi.fn();
  const gl = {
    RENDERER: 1,
    getExtension: (name: string) => {
      if (name === "WEBGL_debug_renderer_info") throw Error("Denied");
      return { loseContext };
    },
    getParameter: () => "Standard GPU",
  };
  expect(graphicsRenderer(gl as unknown as WebGLRenderingContext)).toBe("Standard GPU");
  gl.getParameter = () => { throw Error("Denied"); };
  expect(graphicsRenderer(gl as unknown as WebGLRenderingContext)).toBe("Unavailable");
  expect(loseContext).toHaveBeenCalledTimes(2);
  expect(graphicsRenderer(null)).toBe("Unavailable");
});
