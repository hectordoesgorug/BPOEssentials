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
  await expect(page.getByRole("link",{name:/https:\/\//}).first()).toHaveAttribute("rel","noopener noreferrer");
  await expect(page.getByRole("searchbox")).toHaveCount(0);
});

test("career ribbons, guidance and resource links",async({page})=>{
  await page.goto("/tools/job-search");
  const boards=page.getByRole("tab",{name:"Job Boards"});
  await expect(boards).toHaveAttribute("aria-selected","true");
  await expect(page.getByRole("link",{name:/grabjobs.co\/philippines/})).toBeVisible();
  await boards.focus();await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("heading",{name:"STAR response method"})).toBeVisible();
  await expect(page.locator("details")).toHaveCount(50);
  await page.locator("details summary").first().click();
  await expect(page.getByText("What is evaluated").first()).toBeVisible();
  await page.locator("details").last().locator("summary").click();
  await expect(page.locator("details").last().getByText("Purpose",{exact:true})).toBeVisible();
  await expect(page.getByText(/BPO Essentials is an independent resource/)).toBeVisible();
});
test("learning filters expose active selections and reset",async({page})=>{
  await page.goto("/tools/learning-certificates");
  const category=page.getByRole("button",{name:"Category",exact:true});
  await category.click();
  await page.getByRole("menuitemradio",{name:"AI & Automation"}).click();
  await expect(page.getByRole("button",{name:"Category: AI & Automation"})).toBeVisible();
  await page.getByRole("button",{name:"Learning cost",exact:true}).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await page.getByRole("button",{name:"Reset",exact:true}).click();
  await page.getByRole("button",{name:"Confirm Reset"}).click();
  await expect(category).toBeVisible();
});
test("reading ribbons retain category filtering without search",async({page})=>{
  await page.goto("/tools/suggested-reading");
  await expect(page.getByRole("searchbox")).toHaveCount(0);
  await page.getByRole("tab",{name:"Books"}).click();
  await expect(page.getByRole("searchbox")).toHaveCount(0);
  await page.getByRole("button",{name:"Category",exact:true}).click();
  await page.getByRole("menuitemradio",{name:"Productivity"}).click();
  await expect(page.getByRole("button",{name:"Category: Productivity"})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Deep Work"})).toBeVisible();
});
test("only glossary retains search on narrow screens",async({page})=>{
  await page.setViewportSize({width:360,height:800});
  for(const route of ["job-search","on-the-job","learning-certificates"]){
    await page.goto("/tools/"+route);
    const search=page.getByRole("searchbox");
    await expect(search).toHaveCount(route==="on-the-job"?1:0);
    if(route==="on-the-job")expect((await search.boundingBox())?.width).toBeGreaterThan(140);
  }
});
test("career tones, links and independent interview cards",async({page})=>{
  await page.setViewportSize({width:1700,height:900});
  await page.goto("/tools/job-search");
  const link=page.getByRole("link",{name:/grabjobs.co\/philippines/});
  await expect(link).toHaveCSS("text-decoration-line","underline");
  await expect(link).toHaveCSS("color","rgb(29, 78, 216)");
  await page.getByRole("tab",{name:"Interview Questions"}).click();
  const cards=page.locator("details.career-card");
  await cards.first().locator("summary").click();
  const first=await cards.nth(0).boundingBox(),second=await cards.nth(1).boundingBox();
  expect(first!.y).toBeCloseTo(second!.y,0);
  expect(first!.height).toBeGreaterThan(second!.height);
  await cards.nth(1).locator("summary").click();
  await expect(cards.nth(0)).toHaveAttribute("open","");
  await expect(cards.nth(1)).toHaveAttribute("open","");
  for(const [i,tone] of ["tone-blue","tone-violet","tone-amber","tone-green"].entries())
    await expect(page.locator(".career-star").nth(i)).toHaveClass(new RegExp(tone));
});
test("career filter menus stay on screen at narrow widths",async({page})=>{
  await page.setViewportSize({width:360,height:800});
  for(const route of ["job-search","on-the-job","learning-certificates","suggested-reading"]){
    await page.goto("/tools/"+route);
    for(const trigger of await page.locator(".career-filters button[aria-haspopup=menu]").all()){
      await trigger.click();
      const box=await page.getByRole("menu").boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x+box!.width).toBeLessThanOrEqual(360);
      await page.keyboard.press("Escape");
    }
  }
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
