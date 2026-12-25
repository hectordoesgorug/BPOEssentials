import { expect, test } from "vitest";
import { cloudflareHeaders, deploymentHeaders } from "./deployment-security";

test("normal documents deny media; capture and OCR exceptions are narrowly scoped", () => {
  const rules = deploymentHeaders(true);
  const common = Object.fromEntries(rules[0].headers.map(({ key, value }) => [key, value]));
  expect(common["Permissions-Policy"]).toBe("camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  expect(common["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
  expect(common["X-Frame-Options"]).toBe("DENY");
  expect(common["Referrer-Policy"]).toBe("no-referrer");
  expect(common["X-Content-Type-Options"]).toBe("nosniff");
  expect(rules.map(rule => rule.source)).toEqual(["/:path*", "/batch-4-ocr/worker.min.js", "/media/microphone", "/media/webcam"]);
  expect(rules[1].headers[0].value).toContain("'wasm-unsafe-eval'");
  expect(rules[2].headers[0].value).toContain("camera=(), microphone=(self)");
  expect(rules[3].headers[0].value).toContain("camera=(self), microphone=()");
});

test("Cloudflare overrides detach prior values and cover canonical capture URLs only", () => {
  const blocks = cloudflareHeaders().trim().split("\n\n");
  expect(blocks).toHaveLength(8);
  expect(blocks[0].startsWith("/*\n")).toBe(true);
  expect(blocks[1]).toContain("  ! Content-Security-Policy\n  Content-Security-Policy:");
  for (const block of blocks.slice(2)) {
    expect(block).toContain("  ! Permissions-Policy\n  Permissions-Policy:");
    expect(block).toContain("  ! Content-Security-Policy\n  Content-Security-Policy:");
    expect(block.split("\n")[0]).not.toContain("*");
  }
  expect(blocks.map(block => block.split("\n")[0])).toEqual([
    "/*", "/batch-4-ocr/worker.min.js", "/media/microphone", "/media/microphone/",
    "/media/microphone/index.html", "/media/webcam", "/media/webcam/", "/media/webcam/index.html",
  ]);
});
