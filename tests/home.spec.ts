import { expect, test } from "@playwright/test";
import { version } from "../package.json";

test("the development page loads without errors and fits the viewport", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("BPO Essentials");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: "BPO Essentials" })).toBeVisible();
  await expect(main.getByText(`In development · v${version}`)).toBeVisible();
  await expect(main.getByText(/browser-based toolkit/)).toBeVisible();
  await expect(main.getByText("Tools are not available yet.")).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
