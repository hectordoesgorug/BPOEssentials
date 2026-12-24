import { test, expect } from "@playwright/test";

test("invoice tabs retain keyboard navigation and reset through the header", async ({ page }) => {
  await page.goto("/tools/invoice-generator");
  const tabs = page.getByRole("tablist", { name: "Invoice editor" });
  const details = tabs.getByRole("tab", { name: "Details" });
  await page.getByLabel("Invoice number").fill("INV-123");
  await details.focus();
  await details.press("ArrowRight");
  await expect(tabs.getByRole("tab", { name: "Items" })).toBeFocused();
  await tabs.getByRole("tab", { name: "Items" }).press("End");
  await expect(tabs.getByRole("tab", { name: "Payment & notes" })).toHaveAttribute("aria-selected", "true");
  await tabs.getByRole("tab", { name: "Payment & notes" }).press("Home");
  await expect(page.getByLabel("Invoice number")).toHaveValue("INV-123");
  await expect(page.getByRole("button", { name: "Clear invoice" })).toHaveCount(0);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await page.getByRole("button", { name: "Confirm Reset" }).click();
  await expect(page.getByLabel("Invoice number")).toHaveValue("");
});

test("timer mode buttons select all modes and preserve reset confirmation", async ({ page }) => {
  await page.goto("/tools/focus-break-timer");
  const modes = page.getByRole("group", { name: "Timer mode" });
  for (const name of ["Countdown", "Pomodoro", "Short Break", "Long Break", "Lunch"]) {
    const button = modes.getByRole("button", { name, exact: true });
    await button.focus();
    await button.press("Space");
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(modes.locator('[aria-pressed="true"]')).toHaveCount(1);
  }
  await page.getByRole("button", { name: "Start", exact: true }).click();
  page.once("dialog", dialog => dialog.dismiss());
  await modes.getByRole("button", { name: "Countdown" }).click();
  await expect(modes.getByRole("button", { name: "Lunch" })).toHaveAttribute("aria-pressed", "true");
  page.once("dialog", dialog => dialog.accept());
  await modes.getByRole("button", { name: "Countdown" }).click();
  await expect(modes.getByRole("button", { name: "Countdown" })).toHaveAttribute("aria-pressed", "true");
});

test("shortcut categories filter with keyboard buttons", async ({ page }) => {
  await page.goto("/tools/keyboard-shortcut-directory");
  await expect(page.getByRole("button", { name: "Operating system: Windows" })).toBeVisible();
  const categories = page.getByRole("button", { name: /Command category/ });
  await categories.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  const editing = page.getByRole("menuitemradio", { name: "Text editing" });
  await expect(editing).toBeFocused();
  await editing.press("Enter");
  await expect(categories).toBeFocused();
  await expect(page.getByText("Copy selection", { exact: true })).toBeVisible();
  await expect(page.getByText("Open Run", { exact: true })).toHaveCount(0);
  await categories.press("Enter");
  await expect(editing).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Open Run", { exact: true })).toBeVisible();
});

test("image preset buttons apply dimensions and clear selection on manual edits", async ({ page }) => {
  await page.goto("/tools/image-resizer");
  await page.getByLabel("Images",{exact:true}).setInputFiles("tests/fixtures/batch3/alpha.png");
  const preset = page.getByRole("button", { name: /Square post.*1080/ });
  await preset.focus();
  await preset.press("Enter");
  await expect(preset).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Width", { exact: true })).toHaveValue("1080");
  await expect(page.getByLabel("Height", { exact: true })).toHaveValue("1080");
  const banner = page.getByRole("button", { name: /Profile banner.*1584/ });
  await banner.click();
  await expect(preset).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByLabel("Width", { exact: true })).toHaveValue("1584");
  await expect(page.getByLabel("Height", { exact: true })).toHaveValue("396");
  await page.getByLabel("Width", { exact: true }).fill("800");
  await expect(banner).toHaveAttribute("aria-pressed", "false");
});
