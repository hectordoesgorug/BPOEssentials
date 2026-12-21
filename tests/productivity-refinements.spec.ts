import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { hold, ready } from "./storage";

const main = (page: Page) => page.getByRole("main");
const button = (page: Page, name: string) => main(page).getByRole("button", { name, exact: true });
const chooseAccent = async (page: Page, accent: string) => {
  await page.locator("label.accent-choice").filter({ hasText: accent }).click();
  await ready(page);
};

async function open(page: Page, tool: "daily-checklist" | "notes") {
  await page.goto(`/tools/${tool}`);
  await ready(page);
}

async function exportBackup(page: Page) {
  await page.goto("/settings");
  await ready(page);
  const download = page.waitForEvent("download");
  await button(page, "Export backup").click();
  return JSON.parse(await readFile(await (await download).path(), "utf8"));
}

async function importBackup(page: Page, data: unknown) {
  await page.goto("/settings");
  await ready(page);
  await page.getByLabel("Backup file").setInputFiles({ name: "synthetic.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(data)) });
  await button(page, "Replace local data").click();
  await expect(page.getByText("Backup restored.")).toBeVisible();
}

test("checklists keep accents and manage one-off tasks independently from recurring work", async ({ page }) => {
  await open(page, "daily-checklist");
  await page.getByLabel("New checklist").fill("Client A");
  await button(page, "New checklist").click();
  await ready(page);
  const card = () => main(page).getByRole("article", { name: "Checklist: Client A", exact: true });
  await expect(card()).toBeVisible();
  await expect(card().getByRole("button", { name: /Client A/ })).toHaveAttribute("aria-expanded", "true");
  for (const accent of ["Default", "Teal", "Blue", "Green", "Orange", "Purple", "Pink", "Amber"]) {
    const choice = page.getByRole("radio", { name: accent });
    await chooseAccent(page, accent);
    await expect(choice).toBeChecked();
    await expect(page.getByText(`Selected: ${accent}`)).toHaveCount(0);
  }
  const amber = page.getByRole("radio", { name: "Amber" });
  await amber.focus();
  await expect(amber).toBeFocused();
  await amber.press("ArrowLeft");
  await expect(page.getByRole("radio", { name: "Pink" })).toBeChecked();
  await expect(page.getByText("Selected: Pink")).toHaveCount(0);
  await ready(page);
  await chooseAccent(page, "Teal");

  await page.getByLabel("New recurring task").fill("Review inbox");
  await button(page, "Add recurring task").click();
  await ready(page);
  await expect(page.getByText("0 of 1 complete").first()).toBeVisible();
  await page.getByLabel("New one-off task").fill("Wait for approval");
  await button(page, "Add one-off task").click();
  await ready(page);
  await page.getByLabel("New one-off task").fill("Send report");
  await button(page, "Add one-off task").click();
  await ready(page);
  const oneOff = () => main(page).getByRole("region", { name: "Client A one-off tasks" });
  await expect(oneOff().getByText("0 of 2 complete")).toBeVisible();
  await oneOff().getByRole("button", { name: "Move up one-off task Send report" }).click();
  await expect.poll(() => oneOff().getByRole("checkbox").evaluateAll(items => items.map(item => (item as HTMLInputElement).labels?.[0]?.textContent?.trim()))).toEqual(["Send report", "Wait for approval"]);

  let promptText = "";
  page.once("dialog", dialog => { promptText = dialog.message(); void dialog.accept("Send report Friday"); });
  await oneOff().getByRole("button", { name: "Edit", exact: true }).first().click();
  expect(promptText).toContain("up to 500 characters");
  const completed = oneOff().getByRole("checkbox", { name: "Send report Friday" });
  await completed.click();
  await expect(completed).toBeChecked();
  await ready(page);
  await completed.click();
  await expect(completed).not.toBeChecked();
  await ready(page);
  await completed.click();
  await expect(completed).toBeChecked();
  await ready(page);

  let clearMessage = "";
  page.once("dialog", dialog => { clearMessage = dialog.message(); void dialog.dismiss(); });
  await button(page, "Clear completed one-off tasks").click();
  expect(clearMessage).toContain("Unfinished one-off tasks and all recurring tasks will remain");
  await expect(completed).toBeChecked();
  page.once("dialog", dialog => dialog.accept());
  await button(page, "Clear completed one-off tasks").click();
  await expect(completed).toHaveCount(0);
  await expect(oneOff().getByRole("checkbox", { name: "Wait for approval" })).toBeVisible();
  await expect(main(page).getByRole("checkbox", { name: "Review inbox" })).toBeVisible();

  await page.getByRole("checkbox", { name: "Review inbox" }).click();
  await expect(page.getByRole("checkbox", { name: "Review inbox" })).toBeChecked();
  await ready(page);
  page.once("dialog", dialog => dialog.accept());
  await button(page, "Reset recurring completion").click();
  await expect(page.getByRole("checkbox", { name: "Review inbox" })).not.toBeChecked();
  await expect(oneOff().getByRole("checkbox", { name: "Wait for approval" })).not.toBeChecked();

  await card().getByRole("button", { name: "Duplicate" }).click();
  const copyCard = () => main(page).getByRole("article", { name: "Checklist: Client A copy", exact: true });
  await expect(copyCard()).toBeVisible();
  await copyCard().getByRole("button", { name: /Client A copy/ }).click();
  await expect(copyCard().getByRole("radio", { name: "Teal" })).toBeChecked();
  await expect(copyCard().getByText("0/1")).toBeVisible();
  let deleteMessage = "";
  page.once("dialog", dialog => { deleteMessage = dialog.message(); void dialog.dismiss(); });
  await copyCard().getByRole("button", { name: "Delete list" }).click();
  expect(deleteMessage).toContain("associated one-off tasks");
  await expect(copyCard()).toBeVisible();
  page.once("dialog", dialog => dialog.accept());
  await copyCard().getByRole("button", { name: "Delete list" }).click();
  await expect(card().getByRole("button", { name: /Client A/ })).toBeVisible();
  await expect(oneOff().getByRole("checkbox", { name: "Wait for approval" })).toBeVisible();
  page.once("dialog", dialog => dialog.dismiss());
  await oneOff().getByRole("button", { name: "Delete", exact: true }).last().click();
  await expect(oneOff().getByRole("checkbox", { name: "Wait for approval" })).toBeVisible();
  page.once("dialog", dialog => dialog.accept());
  await oneOff().getByRole("button", { name: "Delete", exact: true }).last().click();
  await expect(oneOff().getByRole("checkbox", { name: "Wait for approval" })).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: "Review inbox" })).toBeVisible();
  page.once("dialog", dialog => dialog.accept());
  await card().getByRole("button", { name: "Delete list" }).click();
  await expect(page.getByText("Create a checklist to get started.")).toBeVisible();
});

test("automatic checklist reset and manual recurring reset leave one-off completion intact", async ({ page }) => {
  await open(page, "daily-checklist");
  await page.getByLabel("New checklist").fill("Daily sample");
  await button(page, "New checklist").click();
  await page.getByLabel("New recurring task").fill("Recurring item");
  await button(page, "Add recurring task").click();
  await ready(page);
  const recurring = page.getByRole("checkbox", { name: "Recurring item" });
  await recurring.click();
  await expect(recurring).toBeChecked();
  await ready(page);
  await page.getByLabel("New one-off task").fill("One-off item");
  await button(page, "Add one-off task").click();
  await ready(page);
  const oneOffItem = page.getByRole("checkbox", { name: "One-off item" });
  await oneOffItem.click();
  await expect(oneOffItem).toBeChecked();
  await ready(page);
  const data = await exportBackup(page);
  Object.assign(data.checklists[0], { dailyEnabled: true, lastReset: { date: "2020-01-01", instant: "2020-01-01T04:00:00Z" } });
  const second = await page.context().newPage();
  await open(second, "daily-checklist");
  await importBackup(page, data);
  await main(second).getByRole("button", { name: /Daily sample/ }).click();
  await expect(second.getByRole("checkbox", { name: "Recurring item" })).not.toBeChecked();
  await expect(second.getByRole("checkbox", { name: "One-off item" })).toBeChecked();
  await second.getByRole("checkbox", { name: "Recurring item" }).click();
  await expect(second.getByRole("checkbox", { name: "Recurring item" })).toBeChecked();
  await ready(second);
  second.once("dialog", dialog => dialog.accept());
  await button(second, "Reset recurring completion").click();
  await expect(second.getByRole("checkbox", { name: "Recurring item" })).not.toBeChecked();
  await expect(second.getByRole("checkbox", { name: "One-off item" })).toBeChecked();
  await second.reload();
  await main(second).getByRole("button", { name: /Daily sample/ }).click();
  await expect(second.getByRole("checkbox", { name: "One-off item" })).toBeChecked();
});

test("checklists stay expanded independently and retain each card's task draft", async ({ page }) => {
  await open(page, "daily-checklist");
  const create = async (name: string) => {
    await page.getByLabel("New checklist").fill(name);
    await button(page, "New checklist").click();
    await ready(page);
    return main(page).getByRole("article", { name: `Checklist: ${name}` });
  };
  const first = await create("Client A");
  await first.getByLabel("New recurring task").fill("Draft for A");
  const second = await create("Client B");
  await expect(first.getByRole("button", { name: /Client A/ })).toHaveAttribute("aria-expanded", "true");
  await expect(second.getByRole("button", { name: /Client B/ })).toHaveAttribute("aria-expanded", "true");
  await first.getByRole("button", { name: /Client A/ }).click();
  await expect(second.getByRole("button", { name: /Client B/ })).toHaveAttribute("aria-expanded", "true");
  await first.getByRole("button", { name: /Client A/ }).click();
  await expect(first.getByLabel("New recurring task")).toHaveValue("Draft for A");
  await first.getByRole("button", { name: "Add recurring task" }).click();
  await ready(page);
  await expect(first.getByRole("checkbox", { name: "Draft for A" })).toBeVisible();
  await expect(second.getByRole("checkbox", { name: "Draft for A" })).toHaveCount(0);
});

test("note accent changes autosave with current text and survive reload", async ({ page }) => {
  await open(page, "notes");
  await button(page, "New note").click();
  await expect(main(page).getByText("Saved", { exact: true })).toBeVisible();
  await page.getByLabel("Note title").fill("Client notes");
  await page.getByLabel("Note body").fill("Newest text stays with the color.");
  await chooseAccent(page, "Purple");
  await expect(main(page).getByText("Saved", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Note title")).toHaveValue("Client notes");
  await expect(page.getByLabel("Note body")).toHaveValue("Newest text stays with the color.");
  await page.reload();
  const listEntry = main(page).getByRole("button", { name: /Client notes/ });
  await expect(listEntry).toHaveClass(/record-accent-purple/);
  await listEntry.click();
  await page.getByRole("button", { name: "Edit note" }).click();
  await expect(page.getByRole("radio", { name: "Purple" })).toBeChecked();
  await expect(page.locator("main section.record-accent-border.record-accent-purple")).toBeVisible();
  const toolbar = main(page).getByRole("toolbar", { name: "Note actions" });
  await expect(toolbar).toBeVisible();
  await expect(toolbar.getByRole("button")).toHaveCount(4);
  for (const name of ["Pin note", "Download note as text", "Copy note", "Delete note"])
    await expect(toolbar.getByRole("button", { name })).toBeVisible();
  await expect(toolbar.getByRole("button", { name: "Duplicate" })).toHaveCount(0);
  const backup = await exportBackup(page);
  expect(backup.backupVersion).toBe(4);
  expect(backup.notes).toHaveLength(1);
  expect(backup.notes[0]).toMatchObject({ accent: "purple", body: "Newest text stays with the color." });
});

test("note accent edits made during an in-flight save keep the latest draft and revision", async ({ page }) => {
  await open(page, "notes");
  await button(page, "New note").click();
  await expect(main(page).getByText("Saved", { exact: true })).toBeVisible();
  const release = await hold(page);
  await page.getByLabel("Note title").fill("In flight");
  await button(page, "Save now").click();
  await release(1, false);
  await page.locator("label.accent-choice").filter({ hasText: "Pink" }).click();
  await expect(page.getByRole("radio", { name: "Pink" })).toBeChecked();
  await release(1);
  await ready(page);
  await expect(main(page).getByText("Saved", { exact: true })).toBeVisible();
  const backup = await exportBackup(page);
  expect(backup.notes).toHaveLength(1);
  expect(backup.notes[0]).toMatchObject({ title: "In flight", accent: "pink" });
});
