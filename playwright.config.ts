import { defineConfig } from "@playwright/test";

const browserName = process.env.TEST_BROWSER ?? "chromium";
if (browserName !== "chromium" && browserName !== "firefox" && browserName !== "webkit") {
  throw new Error("TEST_BROWSER must be chromium, firefox or webkit");
}
// Firefox supports these viewport sizes without Playwright's mobile emulation flag.
const isMobile = browserName !== "firefox";
const baseURL = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./tests",
  // Playwright clears its output directory at startup. Keep other evidence outside it.
  outputDir: "./test-results/playwright",
  use: { baseURL, browserName,
    // Firefox has no Playwright clipboard permission grant. Allow readback in the isolated test profile.
    launchOptions: browserName === "firefox" ? { firefoxUserPrefs: {
      "dom.events.testing.asyncClipboard": true,
      // Save WebP files in the test profile so Playwright can inspect their bytes.
      "browser.download.viewableInternally.enabledTypes": "avif,svg,xml",
    } } : {},
    trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
    { name: "tablet", use: { viewport: { width: 768, height: 1024 }, isMobile } },
    { name: "mobile", use: { viewport: { width: 360, height: 740 }, isMobile } },
  ],
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3100",
    url: baseURL,
    timeout: 60_000,
  },
});
