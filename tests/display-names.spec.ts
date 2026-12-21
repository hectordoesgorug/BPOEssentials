import { expect, test } from "@playwright/test";
import { ready } from "./storage";

const names = [
  ["pdf-to-word-converter", "PDF to Word", "PDF-to-Word Converter"],
  ["pdf-to-image-converter", "PDF to Image", "PDF-to-Image Converter"],
  ["image-to-text", "Image to Text", "Image-to-Text"],
  ["keyboard-shortcut-directory", "Keyboard Shortcuts", "Keyboard Shortcut Directory"],
] as const;

test("display names resolve through search, routes and saved IDs", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  for (const [id, name, previous] of names) {
    await page.getByRole("searchbox", { name: "Search tools" }).fill(previous);
    const link = page.getByRole("main").getByRole("link", { name: new RegExp("^" + name) });
    await expect(link).toHaveAttribute("href", "/tools/" + id);
    await link.click();
    await expect(page.getByRole("heading", { name, exact: true, level: 1 })).toBeVisible();
    await expect(page).toHaveTitle(new RegExp(name));
    await page.getByRole("button", { name: "Add " + name + " to favorites" }).click();
    await expect(page.getByRole("button", { name: "Remove " + name + " from favorites" })).toBeVisible();
    await page.goto("/");
    await ready(page);
  }
  await page.goto("/favorites");
  await ready(page);
  for (const [id, name] of names) {
    await expect(page.getByRole("main").getByRole("link", { name: new RegExp("^" + name) }))
      .toHaveAttribute("href", "/tools/" + id);
  }
});

test("Diagnostics lists Webcam Tester before Speaker and Headphone Tester", async ({ page }) => {
  await page.goto("/");
  const category = page.locator("section").filter({ has: page.getByRole("heading", { name: "Diagnostics", exact: true }) });
  const links = category.getByRole("link");
  await expect(links).toHaveCount(5);
  await expect(links.nth(1)).toHaveAttribute("href", "/tools/webcam-tester");
  await expect(links.nth(2)).toHaveAttribute("href", "/tools/speaker-headphone-tester");
});
