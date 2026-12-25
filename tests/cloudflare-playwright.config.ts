import { defineConfig } from "@playwright/test";

// Separate, explicitly invoked acceptance suite. The normal Vercel suite is unchanged.
export default defineConfig({
  testDir: ".",
  testMatch: "cloudflare-smoke.ts",
  timeout: 120_000,
  workers: 1,
  outputDir: "../test-results/cloudflare",
  use: {
    baseURL: "http://127.0.0.1:8797",
    browserName: "chromium",
    channel: process.env.BPO_USE_SYSTEM_CHROME === "1" ? "chrome" : undefined,
    viewport: { width: 1440, height: 900 },
    launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] },
    trace: "retain-on-failure",
  },
});
