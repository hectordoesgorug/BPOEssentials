import { expect, test } from "@playwright/test";

const routes = [
  ["text-comparison", "Text Comparison"], ["typing-speed-test", "Typing Speed Test"],
  ["keyboard-shortcut-directory", "Keyboard Shortcut Directory"], ["random-number-generator", "Random Number Generator"],
  ["password-generator", "Password Generator"], ["keyboard-tester", "Keyboard Tester"],
  ["speaker-headphone-tester", "Speaker and Headphone Tester"],
];

test("new routes fit the viewport in light and dark themes", async ({ page }) => {
  for (const [route, title] of routes) {
    await page.goto("/tools/" + route);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    for (const theme of ["light", "dark"]) {
      await page.evaluate(t => { document.querySelector("[data-theme]")?.setAttribute("data-theme", t); }, theme);
      const dimensions = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
      expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width);
    }
  }
});

test("comparison runs in a worker, invalidates results and downloads the unfiltered patch", async ({ page }) => {
  await page.goto("/tools/text-comparison");
  await page.getByLabel("Original text").fill("Hello world\n");
  await page.getByLabel("Modified text").fill("hello  world\n");
  await page.getByLabel("Ignore case").check();
  await page.getByLabel("Ignore whitespace").check();
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await expect(page.getByText("Added lines 0 · Removed lines 0 · Unchanged lines 1")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download patch" }).click();
  expect((await download).suggestedFilename()).toBe("comparison.diff");
  await page.getByLabel("Modified text").fill("changed");
  await expect(page.getByRole("heading", { name: "Comparison result" })).toHaveCount(0);
  await page.getByRole("button", { name: "Swap" }).click();
  await expect(page.getByLabel("Original text")).toHaveValue("changed");
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.getByLabel("Original text")).toHaveValue("");
});

test("typing starts, blocks paste, restarts and changes settings", async ({ page }) => {
  await page.goto("/tools/typing-speed-test");
  await page.getByLabel("Duration (minutes)").selectOption("5");
  await page.getByLabel("Difficulty").selectOption("Hard");
  const input = page.getByLabel("Type the passage");
  await input.fill("At");
  await expect(page.getByText("Test in progress.")).toBeVisible();
  const prevented = await input.evaluate(el => !el.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true })));
  expect(prevented).toBe(true);
  await page.getByRole("button", { name: "Restart" }).click();
  await expect(input).toHaveValue("");
  await page.getByRole("button", { name: "Alternate passage" }).click();
  await expect(page.getByText("The timer starts when you type.")).toBeVisible();
});

test("shortcut filters and empty states", async ({ page }) => {
  await page.goto("/tools/keyboard-shortcut-directory");
  await page.getByLabel("Operating system").selectOption("Linux");
  await page.getByLabel("Application or desktop").selectOption("Chrome");
  await page.getByLabel("Search actions or keys").fill("Ctrl + T");
  await expect(page.getByText("Open a new tab")).toBeVisible();
  await page.getByLabel("Search actions or keys").fill("no such shortcut");
  await expect(page.getByText("No shortcuts match these filters.")).toBeVisible();
});

test("number and password generators validate and keep credentials temporary", async ({ page }) => {
  await page.goto("/tools/random-number-generator");
  await page.getByLabel("Minimum").fill("-1");
  await page.getByLabel("Maximum").fill("1");
  await page.getByLabel("Count").fill("3");
  await page.getByLabel("Unique results").check();
  await page.getByLabel("Sort").selectOption("Ascending");
  await page.getByRole("button", { name: "Generate" }).click();
  await expect(page.getByLabel("Generated numbers")).toHaveValue("-1\n0\n1");
  await page.getByLabel("Count").fill("4");
  await page.getByRole("button", { name: "Generate" }).click();
  await expect(page.getByText(/The range has too few/)).toBeVisible();
  await expect(page.getByLabel("Generated numbers")).toHaveValue("-1\n0\n1");
  await page.goto("/tools/password-generator");
  await page.getByLabel("Mode").selectOption("PIN");
  await page.getByLabel("Digits", { exact: true }).fill("12");
  await page.getByRole("button", { name: "Generate" }).click();
  await expect(page.getByText(/Estimated entropy/)).toBeVisible();
  await page.getByLabel("Mode").selectOption("Passphrase");
  await page.getByRole("button", { name: "Generate" }).click();
  await expect(page.getByText(/Estimated entropy/)).toBeVisible();
  await page.getByRole("button", { name: "Clear results" }).click();
  await expect(page.getByRole("heading", { name: "Generated credentials" })).toHaveCount(0);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
});

test("keyboard test captures only focused keys and clears pressed state on blur", async ({ page }) => {
  await page.goto("/tools/keyboard-tester");
  const area = page.getByRole("group", { name: "Keyboard test area" });
  await area.focus();
  await page.keyboard.down("Control");
  await page.keyboard.down("a");
  await expect(page.getByText("ControlLeft + KeyA")).toBeVisible();
  await page.getByRole("button", { name: "Reset" }).focus();
  await expect(page.getByText("ControlLeft + KeyA")).toHaveCount(0);
  await page.keyboard.up("a"); await page.keyboard.up("Control");
  await page.getByRole("button", { name: "Reset" }).click();
  await page.getByRole("combobox", { name: "Representation", exact: true }).selectOption("Compact");
  await expect(page.getByText("NumpadEnter")).toHaveCount(0);
});

test("audio requires activation and supports stop and observations", async ({ page }) => {
  await page.goto("/tools/speaker-headphone-tester");
  await expect(page.getByRole("button", { name: "Stop" })).toBeDisabled();
  await page.getByRole("button", { name: "Sweep" }).click();
  await expect(page.getByText("Playing Sweep.")).toBeVisible();
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByText("Stopped.", { exact: true })).toBeVisible();
  await page.getByLabel("Left channel").selectOption("As expected");
  await page.getByRole("button", { name: "Clear observations" }).click();
  await expect(page.getByLabel("Left channel")).toHaveValue("Not checked");
});

test("new diagnostics favorites and visits appear in navigation lists", async ({ page }) => {
  await page.goto("/tools/keyboard-tester");
  await page.getByRole("button", { name: "Add Keyboard Tester to favorites" }).click();
  await page.goto("/favorites");
  await expect(page.getByRole("main").getByRole("link", { name: /Keyboard Tester/ })).toBeVisible();
  await page.goto("/recent");
  await expect(page.getByRole("main").getByRole("link", { name: /Keyboard Tester/ })).toBeVisible();
});

test("comparison cancels workers on cancel, edits and navigation", async ({ page }) => {
  await page.addInitScript(() => {
    const state = window as unknown as { workerStops: number };
    state.workerStops = 0;
    Object.defineProperty(window, "Worker", { value: class {
      postMessage() {}
      terminate() { state.workerStops++; }
    } });
  });
  await page.goto("/tools/text-comparison");
  await page.getByLabel("Original text").fill("Original");
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByText("Comparison cancelled.")).toBeVisible();
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await page.getByLabel("Modified text").fill("Changed");
  await expect(page.getByRole("button", { name: "Compare", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await page.getByRole("link", { name: "BPO Essentials home" }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { workerStops: number }).workerStops)).toBe(3);
});

test("audio reports unavailable and blocked playback", async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, "AudioContext", { value: undefined, configurable: true }); });
  await page.goto("/tools/speaker-headphone-tester");
  await page.getByRole("button", { name: "Left", exact: true }).click();
  await expect(page.getByText("Web Audio is unavailable in this browser.")).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(window, "AudioContext", { configurable: true, value: class {
      state = "suspended";
      resume() { return Promise.reject(new Error("Playback blocked.")); }
      close() { return Promise.resolve(); }
    } });
  });
  await page.getByRole("button", { name: "Right", exact: true }).click();
  await expect(page.getByText("Playback blocked.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Stop" })).toBeDisabled();
});
