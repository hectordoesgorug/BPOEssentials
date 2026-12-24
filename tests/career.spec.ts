import { expect, test } from "@playwright/test";
import { emptyCareer } from "../src/lib/career-documents";
import { serializeCareerDraft } from "../src/lib/career-drafts";
import { readFile } from "node:fs/promises";
import { ready } from "./storage";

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
test("résumé editing, design and resets preserve the draft",async({page})=>{
  await page.setViewportSize({width:1700,height:900});
  await page.goto("/tools/resume-builder");
  const button=(name:RegExp|string)=>page.getByRole("button",{name});
  await button(/^Personal details/).click();
  await page.getByLabel("Name",{exact:true}).fill("Example Person");
  await page.getByLabel("Email",{exact:true}).fill("example@example.test");
  await button("Back to résumé sections").click();
  await button(/^Professional summary/).click();
  await page.getByLabel("Professional summary").fill("Synthetic summary");
  await button("Back to résumé sections").click();
  await button(/^Work experience/).click();
  await button("Add entry").click();
  await page.getByLabel("Job title").fill("First role");
  await page.getByLabel(/Accomplishments and responsibilities/).fill("First details");
  await button("Done").click();await button("Add entry").click();
  await page.getByLabel("Job title").fill("Second role");await button("Done").click();
  await button("Move entry 2 up").click();
  await expect(page.getByText("Second role",{exact:true}).first()).toBeVisible();
  await button("Remove entry 2").click();await button(/^Second role/).click();
  await expect(page.getByLabel("Job title")).toHaveValue("Second role");await button("Done").click();
  await page.getByRole("tab",{name:"Design"}).click();
  await button(/^Template/).click();
  await button(/^Modern Single-column/).click();
  await expect(button("Apply template")).toBeEnabled();await button("Apply template").click();
  await button("Design groups").click();await button(/^Layout/).click();
  await page.getByRole("checkbox",{name:"Professional summary"}).uncheck();
  await button("Move Work experience up").click();
  await button("Design groups").click();await button("Reset design").click();
  await button(/^Layout/).click();await expect(page.getByRole("checkbox",{name:"Professional summary"})).toBeChecked();
  await page.getByRole("tab",{name:"Write"}).click();
  await button("Back to résumé sections").click();
  await button(/^Professional summary/).click();await expect(page.getByRole("textbox",{name:"Professional summary",exact:true})).toHaveValue("Synthetic summary");
  await button("Zoom in").click();await button("Fit page").click();
  await expect(button("Export PDF")).toBeEnabled();
  await page.getByRole("button",{name:"Reset",exact:true}).click();await button("Confirm Reset").click();
  await button(/^Personal details/).click();await expect(page.getByLabel("Name",{exact:true})).toHaveValue("");
});
test("cover letter composition, preview and export recovery",async({page})=>{
  await page.setViewportSize({width:360,height:800});
  await page.goto("/tools/cover-letter-builder");
  const button=(name:RegExp|string)=>page.getByRole("button",{name});
  await button(/^Sender/).click();await page.getByLabel("Name",{exact:true}).fill("山田 Example");
  await page.getByLabel("Email",{exact:true}).fill("example@example.test");await button("Back to letter sections").click();
  await button(/^Greeting & sign-off/).click();await page.getByLabel("Salutation").fill("Dear team,");
  await page.getByLabel("Complimentary close").fill("Regards");await button("Back to letter sections").click();
  await button(/^Letter content/).click();await page.getByLabel("Opening paragraph").fill("One two three");
  await page.getByLabel("Closing paragraph").fill("Thank you");
  await expect(page.getByText("Letter body · 5 words")).toBeVisible();
  await page.getByLabel("Relevant experience and qualifications").fill("Long example paragraph. ".repeat(160));
  await page.getByLabel("Motivation for applying").fill("Additional motivation. ".repeat(160));
  await expect(page.getByText(/This letter spans/)).toBeVisible();
  await button("Preview").click();await expect(button("Zoom in")).toBeVisible();
  await button("Edit Letter content").first().click();await expect(page.getByLabel("Opening paragraph")).toHaveValue("One two three");
  await button("Export PDF").click();await expect(page.getByText(/PDF cannot encode/)).toBeVisible();
  const download=page.waitForEvent("download");await button("Export DOCX").click();
  expect((await download).suggestedFilename()).toBe("cover-letter.docx");
  await expect(button("Copy plain text")).toBeEnabled();
});
test("builder workspace responds to available width and theme",async({page})=>{
  test.setTimeout(90000);
  for(const width of [360,768,1280,1700,1920])for(const theme of ["Light","Dark"]){
    await page.setViewportSize({width,height:900});await page.goto("/settings");
    await page.getByRole("button",{name:theme,exact:true}).last().click();
    await page.goto("/tools/resume-builder");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    if(width>=1280){
      const collapse=page.getByRole("button",{name:"Collapse sidebar"});
      if(await collapse.isVisible()){await collapse.click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
    }else{await page.getByRole("button",{name:"Preview",exact:true}).click();await page.getByRole("button",{name:"Edit",exact:true}).click();}
  }
});
test("builder design controls and remaining résumé sections",async({page})=>{
  await page.setViewportSize({width:1700,height:900});
  await page.goto("/tools/resume-builder");
  const button=(name:RegExp|string)=>page.getByRole("button",{name});
  for(const name of ["Education","Skills","Certifications and training","Languages","Projects and portfolio","Awards and achievements","Custom sections"]){
    await button(new RegExp("^"+name)).click();await button("Add entry").click();
    const labels:Record<string,string>={Education:"Institution","Certifications and training":"Credential name","Custom sections":"Section title"};
    await page.getByRole("textbox",{name:labels[name]??"Entry title",exact:true}).fill(name+" example");
    await button("Done").click();await button("Back to résumé sections").click();
  }
  await page.getByRole("tab",{name:"Design"}).click();await button(/^Typography/).click();
  await page.getByRole("slider",{name:/Body text size/}).fill("14");
  await page.getByRole("slider",{name:/Heading size/}).fill("20");
  await page.getByRole("slider",{name:/Line spacing/}).fill("1.8");
  await button("Design groups").click();await button(/^Color/).click();await button("Teal").click();
  await button("Design groups").click();await button(/^Page/).click();
  await page.getByLabel("Paper",{exact:true}).selectOption("US Letter");
  await page.getByLabel("Margins").selectOption("Wide");await page.getByLabel("Spacing").selectOption("Roomy");
  await button("Design groups").click();await button(/^Template/).click();
  await button(/^Contemporary Two-column/).click();await button("Apply template").click();
  await button("Design groups").click();await button("Reset design").click();
  await page.getByRole("tab",{name:"Write"}).click();
  await button(/^Education/).click();
  await expect(page.getByText("Education example",{exact:true}).first()).toBeVisible();
  await page.keyboard.press("Tab");
});
test("structured employment dates and contact fields",async({page})=>{
  await page.setViewportSize({width:1920,height:911});await page.goto("/tools/resume-builder");
  const button=(name:RegExp|string)=>page.getByRole("button",{name});
  await button(/^Personal details/).click();await page.getByLabel("Name",{exact:true}).fill("Alex Example");
  await page.getByLabel("Phone number").fill("+63 900 123 4567");
  await button("Back to résumé sections").click();await button(/^Work experience/).click();await button("Add entry").click();
  await page.getByLabel("Job title").fill("Support lead");await page.getByLabel("Employer").fill("Example Co");
  await page.getByLabel("Start date").fill("2022-05");await page.getByLabel("End date").fill("2021-04");
  await page.getByLabel(/Accomplishments/).fill("Resolved requests\nCoordinated handoffs");await button("Done").click();
  await expect(page.getByText(/Check the dates in Work experience/)).toBeVisible();
  await button(/^Support lead/).click();await page.getByRole("checkbox",{name:"Current position"}).check();
  await expect(page.getByLabel("End date")).toHaveCount(0);await button("Done").click();
  await expect(button("Export PDF")).toBeEnabled();
  const canvas=page.locator('[aria-label="Document canvas"]');
  await button("Fit width").click();await expect(button("Fit width")).toHaveAttribute("aria-pressed","true");
  await button("Zoom in").click();await expect(button("Fit width")).toHaveAttribute("aria-pressed","false");
  await button("Fit page").click();await expect(button("Fit page")).toHaveAttribute("aria-pressed","true");
  const before=await button("Fit page").boundingBox();
  await canvas.evaluate(el=>el.scrollTop=el.scrollHeight);
  const after=await button("Fit page").boundingBox();expect(after!.y).toBeCloseTo(before!.y,0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test("draft files validate before replacement and never persist automatically",async({page})=>{
  await page.goto("/tools/cover-letter-builder");
  const button=(name:RegExp|string)=>page.getByRole("button",{name});
  await button(/^Sender/).click();await page.getByLabel("Name",{exact:true}).fill("Current Name");
  const download=page.waitForEvent("download");await button("Save Draft").click();
  expect((await download).suggestedFilename()).toBe("cover-letter-draft.json");
  const input=page.locator('input[type="file"]');
  await input.setInputFiles({name:"bad.json",mimeType:"application/json",buffer:Buffer.from("{")});
  await expect(page.getByText(/not valid JSON/)).toBeVisible();await expect(page.getByLabel("Name",{exact:true})).toHaveValue("Current Name");
  const incoming=emptyCareer(true);incoming.name="Imported Name";incoming.contact.email="import@example.test";
  const file={name:"draft.json",mimeType:"application/json",buffer:Buffer.from(serializeCareerDraft(incoming,true))};
  await input.setInputFiles(file);await expect(page.getByRole("dialog")).toBeVisible();
  await button("Cancel").click();await expect(page.getByLabel("Name",{exact:true})).toHaveValue("Current Name");
  await input.setInputFiles(file);await button("Replace draft").click();
  await button(/^Sender/).click();await expect(page.getByLabel("Name",{exact:true})).toHaveValue("Imported Name");
  await page.reload();await button(/^Sender/).click();await expect(page.getByLabel("Name",{exact:true})).toHaveValue("");
});

for (const letter of [false,true]) test(`${letter?"cover letter":"résumé"} retains its own draft and guards departure`,async({page})=>{
  const route=letter?"cover-letter-builder":"resume-builder", other=letter?"resume-builder":"cover-letter-builder";
  const section=letter?/^Sender/:/^Personal details/, otherSection=letter?/^Personal details/:/^Sender/;
  const marker=letter?"Synthetic letter session":"Synthetic resume session";
  const button=(name:RegExp|string)=>page.getByRole("button",{name,exact:typeof name==="string"});
  const name=page.getByLabel("Name",{exact:true});
  const guarded=()=>page.evaluate(()=>!window.dispatchEvent(new Event("beforeunload",{cancelable:true})));
  const sidebar=async(name:string,route:string)=>{
    const open=button("Open navigation");if(await open.isVisible())await open.click();
    await page.getByRole("navigation",{name:"Main"}).getByRole("link",{name,exact:true}).click();
    await page.waitForURL("**/tools/"+route);
  };
  await page.goto("/tools/"+route);await ready(page);
  await expect.poll(guarded).toBe(false);
  if(await button("Preview").isVisible())await button("Preview").click();
  await button("Zoom in").click();await expect.poll(guarded).toBe(false);
  await page.getByRole("tab",{name:"Design"}).click();await button(/^Page/).click();
  await page.getByLabel("Paper",{exact:true}).selectOption("US Letter");await expect.poll(guarded).toBe(true);
  await page.getByLabel("Paper",{exact:true}).selectOption("A4");await expect.poll(guarded).toBe(false);
  await button("Design groups").click();await page.getByRole("tab",{name:"Write"}).click();
  await button(section).click();await name.fill(marker);
  await expect.poll(guarded).toBe(true);
  await page.getByRole("tab",{name:"Design"}).click();await button(/^Page/).click();
  await page.getByLabel("Paper",{exact:true}).selectOption("US Letter");
  if(!letter){
    await button("Design groups").click();await button(/^Layout/).click();
    await page.getByRole("checkbox",{name:"Professional summary"}).uncheck();await button("Move Work experience up").click();
  }
  await sidebar(letter?"Résumé Builder":"Cover Letter Builder",other);
  await button(otherSection).click();await expect(name).toHaveValue("");await name.fill("Independent draft");
  await page.goBack();await page.waitForURL("**/tools/"+route);
  await button(section).click();await expect(name).toHaveValue(marker);
  await page.getByRole("tab",{name:"Design"}).click();await button(/^Page/).click();
  await expect(page.getByLabel("Paper",{exact:true})).toHaveValue("US Letter");
  if(!letter){
    await button("Design groups").click();await button(/^Layout/).click();
    await expect(page.getByRole("checkbox",{name:"Professional summary"})).not.toBeChecked();
    await expect(button("Move Work experience up")).toBeDisabled();
  }
  await page.goForward();await page.waitForURL("**/tools/"+other);
  await button(otherSection).click();await expect(name).toHaveValue("Independent draft");
  await button("Reset").click();await button("Confirm Reset").click();
  await button(otherSection).click();await expect(name).toHaveValue("");
  await sidebar(letter?"Cover Letter Builder":"Résumé Builder",route);
  await button(section).click();await expect(name).toHaveValue(marker);
  await page.getByRole("navigation",{name:"Breadcrumb"}).getByRole("link",{name:"Home"}).click();
  await page.waitForURL("**/");
  await page.getByRole("searchbox").fill("Word and Character Counter");
  await page.locator(".category-tool-link").first().click();await page.waitForURL("**/tools/word-character-counter");
  await page.goBack();await page.waitForURL("**/");await page.goBack();await page.waitForURL("**/tools/"+route);
  await button(section).click();await expect(name).toHaveValue(marker);
  await page.getByRole("tab",{name:"Design"}).click();await button("Reset design").click();
  await button(/^Page/).click();await expect(page.getByLabel("Paper",{exact:true})).toHaveValue("A4");
  await page.getByRole("tab",{name:"Write"}).click();if(!await name.isVisible())await button(section).click();await expect(name).toHaveValue(marker);
  const saved=page.waitForEvent("download");await button("Save Draft").click();
  expect((await saved).suggestedFilename()).toBe(letter?"cover-letter-draft.json":"resume-draft.json");
  await expect.poll(guarded).toBe(false);
  await name.fill(marker+" edited");await expect.poll(guarded).toBe(true);
  const departing=page.waitForEvent("dialog");
  await page.evaluate(()=>setTimeout(()=>location.reload(),0));
  const dialog=await departing;expect(dialog.type()).toBe("beforeunload");await dialog.dismiss();
  await expect(name).toHaveValue(marker+" edited");
  const input=page.locator('input[type="file"]');
  await input.setInputFiles({name:"bad.json",mimeType:"application/json",buffer:Buffer.from("{")});
  await expect(page.getByText(/not valid JSON/)).toBeVisible();await expect.poll(guarded).toBe(true);
  const incoming=emptyCareer(letter);incoming.name=marker;incoming.contact.email="synthetic@example.test";
  incoming.summary="Synthetic summary";incoming.opening="Synthetic opening";incoming.closing="Thank you";
  incoming.salutation="Dear team,";incoming.signoff="Regards";incoming.recipient="Example team";incoming.position="Example role";
  const file={name:"draft.json",mimeType:"application/json",buffer:Buffer.from(serializeCareerDraft(incoming,letter))};
  await input.setInputFiles(file);await button("Cancel").click();
  await expect(name).toHaveValue(marker+" edited");await expect.poll(guarded).toBe(true);
  await input.setInputFiles(file);await button("Replace draft").click();
  await expect.poll(guarded).toBe(false);await button(section).click();await expect(name).toHaveValue(marker);
  await name.fill(marker+" edited");await name.fill(marker);await expect.poll(guarded).toBe(false);
  for(const format of ["PDF","DOCX"]){
    const downloaded=page.waitForEvent("download");await button("Export "+format).click();
    const bytes=await readFile(await (await downloaded).path());
    expect(bytes.subarray(0,format==="PDF"?4:2).toString()).toBe(format==="PDF"?"%PDF":"PK");
  }
  await name.fill(marker+" final");
  const stored=await page.evaluate(async()=>{
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{const request=indexedDB.open("bpo-essentials");request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
    const stores=Array.from(db.objectStoreNames),tx=db.transaction(stores);
    const data=await Promise.all(stores.map(store=>new Promise<unknown[]>((resolve,reject)=>{const request=tx.objectStore(store).getAll();request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);})));
    db.close();return JSON.stringify([data,Object.entries(localStorage),Object.entries(sessionStorage),location.href]);
  });
  expect(stored).not.toContain(marker);expect(stored).not.toContain("Independent draft");
  await page.getByRole("link",{name:"Settings",exact:true}).filter({visible:true}).first().click();await page.waitForURL("**/settings");
  const backup=page.waitForEvent("download");await button("Export backup").click();
  expect(await readFile(await (await backup).path(),"utf8")).not.toContain(marker);
  await page.goBack();await page.waitForURL("**/tools/"+route);
  await button(section).click();await expect(name).toHaveValue(marker+" final");
  const accepted=page.waitForEvent("dialog");const navigation=page.waitForEvent("framenavigated");
  await page.evaluate(()=>setTimeout(()=>location.reload(),0));
  await (await accepted).accept();await navigation;
  await button(section).click();await expect(name).toHaveValue("");await expect.poll(guarded).toBe(false);
});

test("template sample cards retain their document height",async({page})=>{
  await page.setViewportSize({width:1920,height:911});
  await page.goto("/tools/resume-builder");
  await page.getByRole("tab",{name:"Design"}).click();
  await page.getByRole("button",{name:/^Template/}).click();
  const cards=page.getByRole("button",{name:/^(Classic|Modern|Contemporary)/});
  await expect(cards).toHaveCount(3);
  for(const card of await cards.all()){
    const fits=await card.evaluate(el=>{
      const sheet=el.querySelector("svg")!.getBoundingClientRect();
      const title=el.querySelector("strong")!.getBoundingClientRect();
      return sheet.height>200&&sheet.bottom<=title.top&&title.bottom<=el.getBoundingClientRect().bottom;
    });
    expect(fits).toBe(true);
  }
});
