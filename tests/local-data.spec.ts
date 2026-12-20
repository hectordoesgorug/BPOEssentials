import { abortWrite, read, ready, seedLegacy } from "./storage";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { backup, backupLimit, defaults, storageKey, type Preferences } from "../src/lib/preferences";

const saved: Preferences = {
  ...defaults(),
  theme: "dark",
  favorites: ["json-formatter-validator"],
  recents: [{ toolId: "base64-encoder-decoder", lastVisited: "2026-12-13T06:30:00.000Z" }],
  worldClock: { cityIds: [], format: "24h" },
};

async function raw(page: Page) {
  return JSON.stringify(await read(page));
}

async function seed(page: Page, value = JSON.stringify(saved)) {
  await seedLegacy(page, value);
  await page.goto("/settings");
}

async function selectFile(page: Page, content = JSON.stringify(backup(saved))) {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Restore backup" }).click();
  await (await chooser).setFiles({ name: "test.json", mimeType: "application/json", buffer: Buffer.from(content) });
}

function mode(page: Page, name: string) {
  return page.getByRole("main").getByRole("button", { name, exact: true });
}

function confirm(page: Page, name: string) {
  return page.getByRole("dialog").getByRole("button", { name, exact: true });
}

for (const [trigger, title, detail, action, feedback] of [
  ["Clear Recently Used", "Clear Recently Used?", "Your favorites and other preferences will stay the same.", "Clear Recently Used", "Recently Used cleared."],
  ["Clear All Data", "Clear all BPO Essentials data?", "This removes templates, notes, checklists", "Clear All Data", "Local data cleared."],
  ["Restore backup", "Replace local data?", "This replaces backed-up records and preferences. The separate invoice draft stays untouched.", "Replace local data", "Backup restored."],
]) {
  test(`reopened confirmation keeps its warning and action for ${trigger}`, async ({ page }) => {
    await seed(page);
    await ready(page);
    const before = await page.context().storageState({ indexedDB: true });
    const dialog = page.getByRole("dialog");
    const opener = mode(page, trigger);
    const restored = { ...defaults(), theme: "light" as const };
    const open = () => trigger === "Restore backup"
      ? selectFile(page, JSON.stringify(backup(restored)))
      : opener.press("Enter");

    await open();
    await expect(dialog).toHaveAccessibleName(title);
    await page.keyboard.press("Escape");
    await expect(opener).toBeFocused();
    await open();
    await expect(dialog).toBeVisible();
    // Deliver the previous close after reopening, even when native events ran sooner.
    await dialog.dispatchEvent("close");
    await expect(dialog.getByRole("heading")).toHaveText(title);
    await expect(dialog).toHaveAccessibleDescription(new RegExp(detail));
    await expect(confirm(page, action)).toBeVisible();
    expect(await page.context().storageState({ indexedDB: true })).toEqual(before);
    await confirm(page, action).press("Enter");
    await expect(page.getByText(feedback, { exact: true })).toBeVisible();
    await expect(page.locator("#local-title")).toBeFocused();
    const expected = trigger === "Restore backup" ? restored
      : trigger === "Clear Recently Used" ? { ...saved, recents: [] } : defaults();
    expect(await read(page)).toEqual(expected);
    expect(await page.evaluate(() => localStorage.getItem("unrelated"))).toBe("private");
  });
}

test("backup export contains only approved data and restores after cancellation", async ({ page }) => {
  await seed(page);
  await page.goto("/");
  await page.getByRole("searchbox").fill("secret query");
  await page.goto("/settings");
  await expect(page.getByText(/bytes stored/)).toContainText(String(Buffer.byteLength(JSON.stringify({state: saved, templates: [], checklists: [], notes: [], hashtagCollections: []}))));
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^bpo-essentials-backup-\d{4}-\d\d-\d\d\.json$/);
  const text = await readFile(await file.path(), "utf8");
  expect(JSON.parse(text)).toEqual({ ...backup(saved), exportedAt: expect.any(String) });
  await expect(page.getByText(/Download requested/)).toBeVisible();
  await mode(page, "Light").click();
  await expect(mode(page, "Light")).toHaveAttribute("aria-pressed", "true");
  const before = await raw(page);
  await selectFile(page, text);
  await expect(confirm(page, "Cancel")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("button", { name: "Restore backup" })).toBeFocused();
  expect(await raw(page)).toBe(before);
  await selectFile(page, text);
  await confirm(page, "Replace local data").click();
  await expect(page.getByText("Backup restored.")).toBeVisible();
  await expect(mode(page, "Dark")).toHaveAttribute("aria-pressed", "true");
  expect(await raw(page)).toBe(JSON.stringify(saved));
  for (const [path, id] of [["/favorites", saved.favorites[0]], ["/recent", saved.recents[0].toolId]]) {
    await page.goto(path);
    await expect(page.getByRole("main").locator('a[href^="/tools/"]')).toHaveAttribute("href", "/tools/" + id);
    expect(await raw(page)).toBe(JSON.stringify(saved));
  }
});

test("restored clock preferences keep their order until confirmed reset", async ({ page }) => {
  await seed(page);
  const state = { ...saved, worldClock: { cityIds: ["dubai", "tokyo", "manila"], format: "24h" as const } };
  await selectFile(page, JSON.stringify(backup(state)));
  await confirm(page, "Replace local data").click();
  await expect(page.getByText("Backup restored.")).toBeVisible();
  expect(await raw(page)).toBe(JSON.stringify(state));
  await page.goto("/tools/world-clock");
  const names = page.locator("main article h2");
  const format = (name: string) => page.getByRole("radio", { name, exact: true });
  await expect(names).toHaveText(["Dubai", "Tokyo", "Manila"]);
  await expect(format("24h")).toBeChecked();
  await page.goto("/settings");
  await page.getByRole("button", { name: "Clear All Data" }).click();
  await confirm(page, "Clear All Data").click();
  await expect(page.getByText("Local data cleared.")).toBeVisible();
  await page.goto("/tools/world-clock");
  await expect(names).toHaveText(["Manila", "New York", "London", "Sydney"]);
  await expect(format("12h")).toBeChecked();
});

test("invalid and oversized files never reach confirmation", async ({ page }) => {
  await seed(page);
  for (const text of ["{", JSON.stringify({ ...backup(saved), backupVersion: 5 }),
    ...[["unknown"], ["tokyo", "tokyo"]].map((cityIds) => JSON.stringify({
      ...backup(saved), state: { ...saved, worldClock: { cityIds, format: "24h" } },
    })),
    JSON.stringify({ ...backup(saved), state: { ...saved, favorites: ["unknown"] } })]) {
    await selectFile(page, text);
    await expect(page.getByText("Cannot read this backup. Choose a valid BPO Essentials version 1, 2, 3 or 4 JSON backup.")).toBeVisible();
    await expect(page.getByRole("dialog")).toBeHidden();
    expect(await raw(page)).toBe(JSON.stringify(saved));
  }
  await selectFile(page, " ".repeat(backupLimit + 1));
  await expect(page.getByText(/exceeds the 12 MiB/)).toBeVisible();
  expect(await raw(page)).toBe(JSON.stringify(saved));
});

test("clear operations require confirmation and preserve unrelated data", async ({ page }) => {
  await seed(page);
  const local = page.getByRole("region", { name: "Local data" });
  await local.getByRole("button", { name: "Clear Recently Used" }).click();
  await confirm(page, "Clear Recently Used").click();
  await expect(page.getByText("Recently Used cleared.")).toBeVisible();
  const remaining = JSON.stringify({ ...saved, recents: [] });
  expect(await raw(page)).toBe(remaining);
  await expect(local.getByRole("button", { name: "Clear Recently Used" })).toBeDisabled();
  const reset = local.getByRole("button", { name: "Clear All Data" });
  await reset.click();
  await confirm(page, "Cancel").press("Enter");
  await expect(reset).toBeFocused();
  expect(await raw(page)).toBe(remaining);
  await reset.click();
  await confirm(page, "Clear All Data").press("Enter");
  await expect(mode(page, "System")).toHaveAttribute("aria-pressed", "true");
  expect(await read(page)).toEqual(defaults());
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem("unrelated"))).toBe("private");
  await expect(page.getByText("Local data cleared.")).toBeVisible();
});

test("failed replacement and reset preserve the previous state", async ({ page }) => {
  await seed(page);
  await ready(page);
  await abortWrite(page);
  await selectFile(page, JSON.stringify(backup(defaults())));
  await confirm(page, "Replace local data").click();
  await expect(page.getByText(/Nothing was replaced/)).toBeVisible();
  expect(await raw(page)).toBe(JSON.stringify(saved));
  await expect(mode(page, "Dark")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Clear All Data" }).click();
  await confirm(page, "Clear All Data").click();
  await expect(page.getByText(/Nothing was replaced/)).toBeVisible();
  expect(await raw(page)).toBe(JSON.stringify(saved));
  await expect(mode(page, "Dark")).toHaveAttribute("aria-pressed", "true");
});

test("unreadable records survive ordinary edits and allow confirmed recovery", async ({ page }) => {
  await seed(page, "{");
  await expect(page.getByText(/Saved data is unreadable/)).toBeVisible();
  await mode(page, "Light").click();
  await expect(mode(page, "Light")).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBe("{");
  await selectFile(page);
  await confirm(page, "Replace local data").click();
  await expect(page.getByText(/Saved data is unreadable/)).toHaveCount(0);
  expect(await raw(page)).toBe(JSON.stringify(saved));
});

test("unsupported legacy records survive until confirmed reset", async ({ page }) => {
  await seed(page, '{"schemaVersion":42}');
  await expect(page.getByText(/unsupported version/)).toBeVisible();
  await page.getByRole("button", { name: "Clear All Data" }).click();
  await confirm(page, "Clear All Data").click();
  await expect(page.getByText("Local data cleared.")).toBeVisible();
  expect(await read(page)).toEqual(defaults());
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBeNull();
});

test("blocked storage permits temporary use without promising a save", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() { throw new DOMException("Blocked", "SecurityError"); },
    });
  });
  await page.goto("/settings");
  await expect(page.getByText(/Browser storage is unavailable/)).toBeVisible();
  await mode(page, "Dark").click();
  await expect(mode(page, "Dark")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Restore backup" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Clear All Data" })).toBeDisabled();
  await page.reload();
  await expect(mode(page, "System")).toHaveAttribute("aria-pressed", "true");
});

test("commit notifications synchronize tabs and invalidate stale confirmations", async ({ page, context }) => {
  await seed(page);
  const other = await context.newPage();
  await other.goto("/settings");
  await expect(mode(other, "Dark")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Clear All Data" }).click();
  await mode(other, "Light").click();
  await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", "light");
  await confirm(page, "Clear All Data").click();
  await expect(page.getByText(/Local data changed/)).toBeVisible();
  expect(await raw(page)).toBe(JSON.stringify({ ...saved, theme: "light" }));
});
