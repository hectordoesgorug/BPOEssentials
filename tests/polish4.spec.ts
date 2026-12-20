import { expect, test } from "@playwright/test";
import { unzipSync } from "fflate";
import { readFile } from "node:fs/promises";
import { inspect } from "../src/lib/batch3/image-format";

test("template category colors and clock statuses remain distinct",async({page})=>{
  await page.goto("/tools/communication-templates");
  const categories=["Email","Live Chat","Customer Support","Call Scripts","General Professional Communication"];
  const colors=await Promise.all(categories.map(async name=>page.getByRole("button",{name:new RegExp("^"+name+" ·")}).evaluate(el=>getComputedStyle(el).color)));
  expect(new Set(colors).size).toBe(5);
  await page.clock.setFixedTime(new Date("2026-12-14T01:00:00Z"));
  await page.goto("/tools/world-clock");
  const manila=page.locator("article").filter({has:page.getByRole("heading",{name:"Manila"})});
  await expect(manila.getByText("Within working hours")).toBeVisible();
  const day=await manila.getByText("Day",{exact:true}).evaluate(el=>getComputedStyle(el).color);
  const work=await manila.getByText("Within working hours").evaluate(el=>getComputedStyle(el).color);
  await page.clock.setFixedTime(new Date("2026-12-14T10:00:00Z"));
  await expect(manila.getByText("Outside working hours",{exact:true})).toBeVisible({timeout:5000});
  const night=await manila.getByText("Night",{exact:true}).evaluate(el=>getComputedStyle(el).color);
  const off=await manila.getByText("Outside working hours",{exact:true}).evaluate(el=>getComputedStyle(el).color);
  await page.clock.setFixedTime(new Date("2026-12-14T15:00:00Z"));
  await expect(manila.getByText(/typical sleep period/)).toBeVisible({timeout:5000});
  const sleep=await manila.getByText(/typical sleep period/).evaluate(el=>getComputedStyle(el).color);
  expect(new Set([day,night,work,off,sleep]).size).toBe(5);
});

test("converter applies each effective format without compression settings",async({page})=>{
  await page.goto("/tools/image-format-converter");
  await page.getByLabel("Images",{exact:true}).setInputFiles(["alpha.png","alpha.webp"].map(n=>"tests/fixtures/batch3/"+n));
  await page.getByLabel("Output format").selectOption("image/jpeg");
  await page.getByLabel("Format for alpha.png").selectOption("image/png");
  await expect(page.getByLabel("Target size in KiB (optional)")).toHaveCount(0);
  await page.getByRole("button",{name:"Convert",exact:true}).click();
  await expect(page.getByRole("button",{name:"Download",exact:true})).toBeEnabled();
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download",exact:true}).click();
  const entries=unzipSync(await readFile(await (await download).path()));
  expect(inspect(entries["alpha.png"]).mime).toBe("image/png");
  expect(inspect(entries["alpha.jpg"]).mime).toBe("image/jpeg");
});

for(const [route,action] of [["image-compressor","Compress"],["image-resizer","Resize"],["image-format-converter","Convert"]]){
  test("clear cancels "+route+" and prevents stale output",async({page})=>{
    await page.addInitScript(()=>{
      const original=Worker.prototype.postMessage;
      Object.defineProperty(Worker.prototype,"postMessage",{value:function(this:Worker,message:unknown){
        window.setTimeout(()=>Reflect.apply(original,this,[message]),1000);
      }});
    });
    await page.goto("/tools/"+route);
    await page.getByLabel("Images",{exact:true}).setInputFiles("tests/fixtures/batch3/alpha.png");
    await page.getByRole("button",{name:action,exact:true}).click();
    await page.getByRole("button",{name:"Clear",exact:true}).click();
    await expect(page.getByText("No image loaded")).toBeVisible();
    await page.waitForTimeout(1200);
    await expect(page.getByRole("heading",{name:"Image comparison"})).toHaveCount(0);
    await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
    if(route==="image-compressor"){
      await page.getByLabel("Images",{exact:true}).setInputFiles("tests/fixtures/batch3/alpha.png");
      await expect(page.getByLabel("Output format")).toHaveValue("image/webp");
    }
  });
}

test("renamer clears files immediately and retains configuration",async({page})=>{
  await page.goto("/tools/bulk-file-renamer");
  const file={name:"Sample.TXT",mimeType:"text/plain",buffer:Buffer.from("original")};
  await page.getByLabel("Source files").setInputFiles(file);
  await page.getByRole("radio",{name:"Lowercase"}).check();
  await page.getByLabel("New name pattern").fill("{name}-{n}");
  await expect(page.getByText("sample-01.txt")).toBeVisible();
  await expect(page.getByRole("button",{name:"Download ZIP"})).toBeEnabled();
  await page.getByRole("button",{name:"Clear",exact:true}).click();
  await expect(page.getByText("sample-01.txt")).toHaveCount(0);
  await expect(page.getByLabel("New name pattern")).toHaveValue("{name}-{n}");
  await expect(page.getByRole("radio",{name:"Lowercase"})).toBeChecked();
  await page.getByLabel("Source files").setInputFiles(file);
  await expect(page.getByText("sample-01.txt")).toBeVisible();
  page.once("dialog",dialog=>dialog.accept());
  await page.getByRole("button",{name:"Reset",exact:true}).click();
  await page.getByRole("button",{name:"Confirm Reset"}).click();
  await expect(page.getByLabel("New name pattern")).toHaveValue("{name}");
});

test("work hours overtime and resize presets retain their behavior",async({page})=>{
  await page.goto("/tools/work-hours-calculator");
  await page.getByLabel("Overtime",{exact:true}).first().fill("120");
  await page.getByRole("button",{name:"Calculate",exact:true}).click();
  await expect(page.getByRole("button",{name:"Duplicate shift 1"})).toBeVisible();
  await expect(page.getByRole("button",{name:"Delete shift 1"})).toBeVisible();
  await expect(page.getByLabel("Calculation summary").filter({hasText:"37h 00m"})).toBeVisible();
  await page.goto("/tools/image-resizer");
  await page.getByLabel("Images",{exact:true}).setInputFiles("tests/fixtures/batch3/alpha.png");
  await page.getByRole("button",{name:/Portrait post/}).click();
  await expect(page.getByLabel("Width",{exact:true})).toHaveValue("1080");
  await expect(page.getByLabel("Height",{exact:true})).toHaveValue("1350");
  await page.getByLabel("Width",{exact:true}).fill("800");
  await expect(page.getByRole("button",{name:/Portrait post/})).toHaveAttribute("aria-pressed","false");
  await page.getByRole("button",{name:"Clear",exact:true}).click();
  await expect(page.getByText("No image loaded")).toBeVisible();
  await page.getByLabel("Images",{exact:true}).setInputFiles("tests/fixtures/batch3/alpha.png");
  await expect(page.getByLabel("Width",{exact:true})).toHaveValue("1280");
});

test("JSON actions preserve formatting and validation",async({page})=>{
  await page.goto("/tools/json-formatter-validator");
  await page.getByLabel("Original text").fill('{"a":1}');
  await page.getByRole("button",{name:"Format",exact:true}).click();
  await expect(page.getByLabel("Output",{exact:true})).toHaveValue('{\n  "a": 1\n}');
  await page.getByRole("button",{name:"Minify",exact:true}).click();
  await expect(page.getByLabel("Output",{exact:true})).toHaveValue('{"a":1}');
  await page.getByRole("button",{name:"Validate",exact:true}).click();
  await expect(page.getByText(/valid JSON/i)).toBeVisible();
});
