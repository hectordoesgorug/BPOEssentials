import { expect, test, type Locator, type Page } from "@playwright/test";
import { committedTheme, ready } from "./storage";

async function colors(control: Locator) {
  return control.evaluate(element => {
    const style = getComputedStyle(element);
    const canvas = document.createElement("canvas"); canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d")!;
    function luminance(color: string) {
      ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1);
      const channels = Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3).map(x => {
        const c = x / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
      });
      return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
    }
    const fg = luminance(style.color), bg = luminance(style.backgroundColor);
    return { foreground: style.color, background: style.backgroundColor, opacity: Number(style.opacity),
      ratio: (Math.max(fg, bg) + .05) / (Math.min(fg, bg) + .05), outline: style.outlineStyle, outlineWidth: style.outlineWidth };
  });
}

async function states(page: Page, control: Locator) {
  await expect(control).toBeEnabled();
  await page.mouse.move(0, 0);
  const normal = await colors(control);
  await control.hover();
  const hovered = await colors(control);
  await page.mouse.down();
  const active = await colors(control);
  await page.mouse.move(0, 0); await page.mouse.up();
  await page.keyboard.press("Tab"); await control.focus();
  await expect(control).toBeFocused();
  const focused = await colors(control);
  expect(focused.outline).not.toBe("none");
  expect(parseFloat(focused.outlineWidth)).toBeGreaterThanOrEqual(2);
  for (const state of [normal, hovered, active, focused]) {
    expect(state.opacity).toBe(1); expect(state.ratio).toBeGreaterThanOrEqual(4.5);
  }
  return { normal, hovered, active, focused };
}

for (const [theme, scheme] of [["light", "light"], ["dark", "dark"], ["system", "dark"], ["system", "light"]] as const) {
  test(`primary workbench contrast in ${theme} (${scheme} system appearance)`, async ({ page }, info) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/settings"); await ready(page);
    await page.getByRole("button", { name: theme[0].toUpperCase() + theme.slice(1), exact: true }).last().click();
    await committedTheme(page, theme);
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const go = async (route: string) => { await page.goto("/tools/" + route); await ready(page); };
    const report: Record<string, unknown> = {};
    await go("focus-break-timer"); await button("Start").click();
    report.timer = await states(page, button("Pause"));
    await go("pdf-editor");
    await page.locator('input[type="file"]').first().setInputFiles("tests/fixtures/batch3/office-a.pdf");
    await button("Add document").click(); await button("Export PDF").click();
    report.editor = await states(page, button("Download PDF"));
    await go("pdf-signature-placement");
    await page.getByLabel("PDF document").setInputFiles("tests/fixtures/batch3/office-a.pdf");
    const disabled = button("Download signed PDF");
    await expect(disabled).toBeDisabled();
    const disabledNormal = await colors(disabled); await disabled.hover();
    const disabledHover = await colors(disabled);
    expect(disabledNormal.opacity).toBe(.5); expect(disabledHover).toEqual(disabledNormal);
    report.disabled = disabledHover;
    await page.getByRole("radio", { name: "Type", exact: true }).check();
    await page.getByLabel("Signature text").fill("Synthetic signature"); await button("Add Placement").click();
    report.signature = await states(page, button("Download signed PDF"));
    for (const [route, action] of [["image-compressor", "Compress"], ["image-resizer", "Resize"], ["image-format-converter", "Convert"]]) {
      await go(route); await page.getByLabel("Images", { exact: true }).setInputFiles("tests/fixtures/batch3/alpha.png");
      report[action] = await states(page, button(action));
      await button(action).click(); report[route] = await states(page, button("Download"));
    }
    await go("add-caption");
    await page.getByLabel("Image", { exact: true }).setInputFiles("tests/fixtures/batch3/alpha.png");
    await page.getByRole("radio", { name: "Caption Bar" }).check();
    await page.getByLabel("Caption", { exact: true }).fill("Synthetic caption");
    report.caption = await states(page, button("Download JPG"));
    await go("date-working-days-calculator");
    report.calculator = await states(page, button("Calculate"));
    await info.attach("computed contrast", { body: JSON.stringify(report, null, 2), contentType: "application/json" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
