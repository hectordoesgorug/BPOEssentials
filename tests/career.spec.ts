import { expect, test } from "@playwright/test";

const pages=[["job-search","Job Search"],["on-the-job","On the Job"],["learning-certificates","Learning & Certificates"],["suggested-reading","Suggested Reading"],["resume-builder","Résumé Builder"],["cover-letter-builder","Cover Letter Builder"]] as const;

for(const theme of ["Light","Dark"]){
  for(const width of [360,768,1280,1700]){
    test(`career pages fit at ${width} in ${theme}`,async({page})=>{
      await page.setViewportSize({width,height:900});
      await page.goto("/settings");
      await page.getByRole("button",{name:theme,exact:true}).last().click();
      for(const [route,name] of pages){
        await page.goto("/tools/"+route);
        await expect(page.getByRole("heading",{name,exact:true})).toBeVisible();
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
      }
    });
  }
}
test("reference filtering and reset",async({page})=>{
  await page.goto("/tools/on-the-job");
  await page.getByRole("searchbox").fill("average handle time");
  await expect(page.getByRole("heading",{name:"AHT",exact:true})).toBeVisible();
  await page.getByRole("searchbox").fill("no such term");
  await expect(page.getByText("No matching results.")).toBeVisible();
  await page.getByRole("button",{name:"Reset",exact:true}).click();
  await page.getByRole("button",{name:"Confirm Reset"}).click();
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await page.getByRole("tab",{name:"Work Software"}).click();
  await expect(page.getByRole("link",{name:/Visit source/}).first()).toHaveAttribute("rel","noopener noreferrer");
});
test("builder edits and reset remain temporary",async({page})=>{
  await page.goto("/tools/resume-builder");
  await page.getByLabel("Name",{exact:true}).fill("Example Person");
  await page.getByLabel("Contact information").fill("example@example.test");
  await page.getByLabel("Professional summary").fill("Synthetic summary");
  await page.getByRole("radio",{name:"Modern",exact:true}).check();
  await expect(page.getByRole("button",{name:"Export PDF"})).toBeEnabled();
  await page.getByRole("button",{name:"Add entry"}).first().click();
  await page.getByLabel("Entry title").first().fill("First role");
  await page.getByRole("button",{name:"Reset",exact:true}).click();
  await page.getByRole("button",{name:"Confirm Reset"}).click();
  await expect(page.getByLabel("Name",{exact:true})).toHaveValue("");
  await expect(page.getByRole("radio",{name:"Classic",exact:true})).toBeChecked();
});
