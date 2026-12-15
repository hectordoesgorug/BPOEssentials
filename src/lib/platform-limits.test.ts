import { expect, test } from "vitest";
import { captionLimit, captionPlatforms, platformLimits } from "./platform-limits";

test("catalog separates verified publishing restrictions, guidelines and unavailable limits", () => {
  expect(platformLimits.find((item) => item.id === "x-post")).toMatchObject({ limit: 280, kind: "restriction", source: expect.stringContaining("help.x.com") });
  expect(platformLimits.find((item) => item.id === "linkedin-post")).toMatchObject({ limit: 3000, kind: "restriction" });
  expect(platformLimits.find((item) => item.id === "pinterest-description")).toMatchObject({ limit: 800, kind: "restriction" });
  expect(platformLimits.find((item) => item.id === "youtube-title")).toMatchObject({ limit: 100, kind: "restriction" });
  expect(platformLimits.find((item) => item.id === "youtube-description")).toMatchObject({ limit: 5000, kind: "restriction" });
  expect(platformLimits.find((item) => item.id === "seo-description")).toMatchObject({ limit: 160, kind: "guideline", source: expect.stringContaining("ahrefs.com"), relatedSource: expect.stringContaining("developers.google.com"), caveat: expect.stringContaining("not a Google limit") });
  expect(platformLimits.find((item) => item.id === "sms")).toMatchObject({ limit: 160, kind: "guideline", caveat: expect.stringContaining("UCS-2 allows 70") });
  for (const id of ["instagram-caption", "facebook-post", "tiktok-caption"]) {
    expect(platformLimits.find((item) => item.id === id)).toMatchObject({ limit: null, kind: "unverified" });
  }
  expect(captionLimit("Threads", 42)?.limit).toBe(500);
  expect(captionLimit("YouTube description", 42)?.limit).toBe(5000);
  expect(captionLimit("Instagram", 42)?.limit).toBeNull();
  expect(captionLimit("Custom", 42)?.limit).toBe(42);
  expect(captionPlatforms).toEqual(["Instagram", "TikTok", "Facebook", "LinkedIn", "X/Twitter", "Threads", "YouTube description", "Custom"]);
});

test("verified entries carry a content type and dated provenance", () => {
  for (const item of platformLimits) {
    expect(item.contentType).not.toBe("");
    expect(item.verifiedOn).toMatch(/^2026-12-15$/);
    if (item.kind !== "unverified") expect(item.source).toMatch(/^https:\/\//);
  }
});
