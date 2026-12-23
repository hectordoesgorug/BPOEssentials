import { expect, test } from "@playwright/test";
import { ready } from "./storage";

test("search reveals the current tool and breadcrumbs return to its category", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.getByRole("searchbox").fill("Cover Letter Builder");
  await page.locator(".category-tool-link").first().click();
  const trail = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(trail.locator('[aria-current="page"]')).toHaveText("Cover Letter Builder");
  await expect(trail.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
  const open = page.getByRole("button", { name: "Open navigation" });
  if (await open.isVisible()) await open.click();
  await expect(page.getByRole("navigation", { name: "Main" }).locator('[aria-current="page"]')).toBeInViewport();
  await page.keyboard.press("Escape");
  await trail.getByRole("link", { name: "Career & Resources" }).click();
  await expect(page.locator("#tools-career-resources")).toBeInViewport();
  await expect(page.locator(".category-card")).toHaveCount(12);
});

test("share sends only the public route and provides a copyable fallback", async ({ page }) => {
  await page.goto("/tools/text-cleaner?private=1#secret");
  await ready(page);
  await page.locator("#source").fill("private text");
  const url = "https://bpo-essentials.vercel.app/tools/text-cleaner";
  const button = page.getByRole("button", { name: "Share", exact: true });
  await page.evaluate(() => {
    Object.defineProperty(navigator, "share", { configurable: true, value: async (data: ShareData) => {
      document.body.dataset.shared = JSON.stringify(data);
    } });
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
      writeText: async (text: string) => { document.body.dataset.copied = text; },
    } });
  });
  await button.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-shared", JSON.stringify({ url }));
  await page.evaluate(() => Object.defineProperty(navigator, "share", { value: async () => {
    throw new DOMException("Cancelled", "AbortError");
  } }));
  await button.click();
  await expect(page.locator("body")).not.toHaveAttribute("data-copied", url);
  await expect(page.getByText(/Clipboard unavailable/)).toHaveCount(0);
  await page.evaluate(() => Object.defineProperty(navigator, "share", { value: undefined }));
  await button.click();
  await expect(page.locator("body")).toHaveAttribute("data-copied", url);
  await expect(page.getByText("Link copied.")).toBeVisible();
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await button.click();
  await expect(page.getByLabel(/Clipboard unavailable/)).toHaveValue(url);
  await page.keyboard.press("Escape");
  await expect(page.getByLabel(/Clipboard unavailable/)).toHaveCount(0);
  const clear = page.locator(".clear-action");
  await clear.focus();
  await expect(clear).toHaveCSS("border-top-width", "0px");
  await expect(clear).toHaveAccessibleDescription("Clear source text and restore cleaning options.");
  await clear.press("Enter");
  await expect(page.locator("#source")).toHaveValue("");
});
