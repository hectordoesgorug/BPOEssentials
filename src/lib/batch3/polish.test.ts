import { expect, test } from "vitest";
import { calculateHours, shift } from "../schedule";
import { earningsEstimate, workHoursCsv, workHoursSummary } from "../work-hours";
import { hoursInvoice } from "../hours-invoice";
import type { HoursSnapshot } from "@/components/hours-session";
import { defaultRename, checkRenameFiles, renameLimits, renamePatternFiles } from "./rename-pattern";
import { imagePresets } from "./image-presets";
import { pdfInspectionBudget, pdfLimits } from "./pdf-limits";

test("additional overtime extends the shift once and flows into earnings and invoice imports",()=>{
  const rows=[{...shift,unpaid:"60",extra:"120"}];
  const result=calculateHours(rows,"480");
  expect(result.total).toEqual({gross:600,net:540,regular:420,overtime:120});
  expect(calculateHours(rows,"300","total-period").total).toEqual({gross:600,net:540,regular:300,overtime:240});
  expect(calculateHours([{...shift,extra:""}],"480").total.overtime).toBe(0);
  const earnings=earningsEstimate(result.total,"12","USD","1.5");
  expect(earnings?.total).toBe(12000n);
  const snapshot:HoursSnapshot={rows:rows.map(row=>({...row,day:"Monday"})),result,rate:"12",currency:"USD",multiplier:"1.5"};
  expect(hoursInvoice(snapshot,"total","12","USD").total).toBe(12000n);
  expect(workHoursCsv(rows,result,"12","USD","1.5")).toContain('"120","600","540","420","120"');
  expect(workHoursSummary(rows,result,"12","USD","1.5",earnings)).toContain("additional overtime 120 min");
});

test("effective duration and dated overlap include additional overtime",()=>{
  const first={...shift,startDate:"2026-12-16",endDate:"2026-12-16",extra:"120"};
  const second={...shift,startDate:"2026-12-16",endDate:"2026-12-16",start:"18:00",end:"20:00"};
  expect(()=>calculateHours([first,second],"480")).toThrow(/overlap/);
  expect(()=>calculateHours([{...shift,extra:"1000"}],"480")).toThrow(/24 hours/);
  for(const extra of ["-1","1.5","abc"])expect(()=>calculateHours([{...shift,extra}],"480")).toThrow();
  expect(calculateHours([second,{...first,extra:"60"}],"480").total.overtime).toBe(60);
});

const file=(name:string,content:string,date=Date.UTC(2026,0,2,12))=>new File([content],name,{lastModified:date});
test("patterns expand literals, ordered numbering, dates, transformations and extension cases",async()=>{
  const files=[file("B photo.JPG","second"),file("A photo.JPG","first")];
  const result=renamePatternFiles(files,{...defaultRename,pattern:"{today}-{name}-{n}.{ext}",find:"photo",replacement:"shot",
    casing:"upper",spaces:"hyphen",extension:"lower",start:"3",step:"2"},Date.UTC(2026,0,3,12));
  expect(result.map(x=>x.name)).toEqual(["2026-01-03-A-SHOT-03.jpg","2026-01-03-B-SHOT-05.jpg"]);
  expect(await result[0].file.text()).toBe("first");
  expect(files[1].name).toBe("A photo.JPG");
  expect(renamePatternFiles(files,{...defaultRename,pattern:"{date}-{original}",dateFormat:"compact",order:"input",reverse:true},0)[0].name)
    .toBe("20260102-A photo.jpg");
  expect(()=>renamePatternFiles(files,{...defaultRename,pattern:"{eval}"},0)).toThrow(/placeholder/);
});

test("portable names, collision suffixes and disabled collision handling",()=>{
  const files=[file("CON.txt","a"),file("con.TXT","b"),file("é.txt","c"),file("e\u0301.txt","d")];
  const result=renamePatternFiles(files,{...defaultRename,order:"input"},0);
  expect(result.map(x=>x.name)).toEqual(["_CON.txt","_con (2).txt","é.txt","é (2).txt"]);
  expect(result[1].warnings).toContain("Collision suffix added");
  expect(()=>renamePatternFiles(files,{...defaultRename,suffix:false},0)).toThrow(/Conflicting/);
  expect(renamePatternFiles([file(".env",""),file("archive.tar.gz","")],defaultRename,0).map(x=>x.name))
    .toEqual([".env","archive.tar.gz"]);
  expect(renameLimits(true)).toMatchObject({count:100,input:60*1024**2,zip:60*1024**2});
  expect(()=>checkRenameFiles(Array(101).fill(files[0]),false)).toThrow(/101/);
  expect(()=>checkRenameFiles([{size:126*1024**2} as File],false)).toThrow(/126.00.*125/);
});

test("preset inventory and PDF limits match the configured resource policy",()=>{
  expect(Object.values(imagePresets).flat()).toHaveLength(22);
  expect(imagePresets).toEqual({
    Instagram:[["Square post",1080,1080],["Portrait post",1080,1350],["Story / Reel",1080,1920],["Landscape post",1080,566]],
    Facebook:[["Shared image",1200,630],["Cover photo",851,315],["Event cover",1920,1005],["Story",1080,1920]],
    LinkedIn:[["Post image",1200,627],["Profile banner",1584,396],["Company logo",400,400]],
    "X / Twitter":[["Post image",1600,900],["Header",1500,500]],
    YouTube:[["Thumbnail",1280,720],["Channel banner",2560,1440]],
    Pinterest:[["Standard pin",1000,1500]],TikTok:[["Video cover",1080,1920]],
    Other:[["Profile photo",800,800],["Email header",600,200],["Website hero (Full HD)",1920,1080],["Zoom / Teams background",1920,1080],["Etsy listing",2000,2000]],
  });
  expect(pdfLimits(false)).toMatchObject({input:50*1024**2,total:100*1024**2,pages:300});
  expect(pdfLimits(true)).toMatchObject({input:25*1024**2,total:50*1024**2,pages:150});
  expect(pdfInspectionBudget).toBe(32*1024**2);
});
