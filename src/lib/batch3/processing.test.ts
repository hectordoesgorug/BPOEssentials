import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test, expect } from "vitest";
import * as pdfLib from "pdf-lib";
import fonts from "./font-catalog.json";
import { renameFiles } from "./rename";
import { storeZip } from "./files";
import { palette, geometry } from "./image-geometry";
import { inspect } from "./image-format";
import { invoiceTotals, minorUnits, roundDivide } from "./invoice-calculation";
import { pageChoices, placementTransform, viewportSize } from "./pdf-client";
import { pdfLimits, processPdf } from "./pdf-core";
import { createInvoice } from "./invoice-layout";
import type { PageViewport } from "pdfjs-dist";

const fixture = (name:string) => new Uint8Array(readFileSync("tests/fixtures/batch3/"+name));
test("ordered rename operations preserve extensions and bytes through portable duplicate names",async()=>{
  const files=[new File(["a"],"aux.tar.gz"),new File(["b"],"other.tar.gz")];
  const result=renameFiles(files,[{kind:"Replace name",value:"con",replacement:""},{kind:"Uppercase",value:"",replacement:""}],"input");
  expect(result.map(item=>item.name)).toEqual(["_CON.tar.gz","_CON (2).tar.gz"]);
  expect(await Promise.all(result.map(item=>item.file.text()))).toEqual(["a","b"]);
  const long=new File([],"ñ".repeat(150)+".txt");
  const [output]=renameFiles([long],[],"input");
  expect(new TextEncoder().encode(output.name).length).toBeLessThanOrEqual(240);
  expect(output.name).toMatch(/\.txt$/);
});

test("ZIP applies the archive budget and cancellation stops before processing another entry",async()=>{
  const entries=[
    {name:"first.txt",file:new Blob(["first"])},
    {name:"second.txt",file:new Blob(["second"])},
  ];
  const controller=new AbortController();
  await expect(storeZip(entries,32,controller.signal)).rejects.toThrow(/output limit/);
  const progress:string[]=[];
  await expect(storeZip(entries,4096,controller.signal,message=>{
    progress.push(message);
    controller.abort();
  })).rejects.toMatchObject({name:"AbortError"});
  expect(progress).toEqual(["Archived 1 of 2"]);
});

test("image admission reads EXIF, alpha formats and rejects animation and malformed input",()=>{
  expect(inspect(fixture("o6.jpg"))).toMatchObject({mime:"image/jpeg",orientation:6,w:80,h:48});
  expect(inspect(fixture("alpha.webp")).mime).toBe("image/webp");
  expect(inspect(fixture("alpha.png")).mime).toBe("image/png");
  expect(()=>inspect(fixture("animated.png"))).toThrow(/Animated/);
  expect(()=>inspect(fixture("alpha.webp").slice(0,30))).toThrow();
});
test("resize geometry separates the requested box from the drawn image and prevents upscaling",()=>{
  expect(geometry(160,80,{width:80,height:80,mode:"fit",pad:true})).toEqual({w:80,h:80,drawW:80,drawH:40,x:0,y:20});
  expect(geometry(160,80,{width:80,height:80,mode:"fill"})).toMatchObject({w:80,h:80,x:-40,drawW:160});
  expect(geometry(160,80,{width:20,height:20,percent:.001})).toMatchObject({w:1,h:1});
  expect(()=>geometry(160,80,{width:300,height:300,mode:"fill",noUpscale:true})).toThrow(/upscaling/);
});
test("deterministic palette ignores transparent pixels and weights alpha",()=>{
  const data=new Uint8ClampedArray([255,0,0,255,0,0,255,85,0,255,0,0]);
  const result=palette(data,2);
  expect(result.map(entry=>[entry.hex,entry.percent])).toEqual([["#ff0000",75],["#0000ff",25]]);
  expect(palette(data,2)).toEqual(result);
});
test("all approved fonts have pinned local files, matched licenses and bounded delivery",()=>{
  const counts=Object.fromEntries(["Sans Serif","Serif","Display","Handwriting","Monospace"].map(category=>[category,fonts.filter(font=>font.category===category).length]));
  expect(Object.values(counts)).toEqual([35,25,15,15,10]);
  expect(new Set(fonts.map(font=>font.id)).size).toBe(100);
  for(const font of fonts){
    const contents=readFileSync("public"+font.font);
    expect(contents.length).toBe(font.bytes);
    expect(createHash("sha256").update(contents).digest("hex")).toBe(font.sha256);
    expect(readFileSync("public"+font.license,"utf8")).toMatch(/SIL OPEN FONT LICENSE/i);
    expect(font.source).toMatch(/^https:\/\/github\.com\/google\/fonts\/tree\/[0-9a-f]{40}\//);
  }
  expect(fonts.reduce((sum,font)=>sum+font.bytes,0)).toBeLessThan(15*1024**2);
  expect(fonts.map(font=>font.bytes).sort((a,b)=>b-a).slice(0,4).reduce((a,b)=>a+b,0)).toBeLessThan(500*1024);
});
test("invoice line rounding precedes discount and tax; zero- and three-unit currencies use exact ties",()=>{
  const items=[{description:"One",quantity:"1",unitPrice:"0.005"},{description:"Two",quantity:"1",unitPrice:"0.005"}];
  const values=invoiceTotals({items,discount:{kind:"percent",value:"25"},tax:"50"});
  expect([values.subtotal,values.discount,values.taxable,values.tax,values.total]).toEqual([2n,1n,1n,1n,2n]);
  expect(invoiceTotals({currency:"JPY",items:[{...items[0],unitPrice:"0.5"}]}).total).toBe(1n);
  expect(invoiceTotals({currency:"BHD",items:[{...items[0],unitPrice:"0.0005"}]}).total).toBe(1n);
  expect(roundDivide(-5n,2n)).toBe(-3n);
  expect(Object.keys(minorUnits)).toHaveLength(20);
  expect(()=>invoiceTotals({items,discount:{kind:"fixed",value:"1"}})).toThrow(/subtotal/);
});
test("PDF ranges, raster limits and inverse viewport coordinates fail or map explicitly",()=>{
  expect(pageChoices("3,1-2",3)).toEqual([2,0,1]);
  expect(()=>pageChoices("1,1",3)).toThrow(/duplicate/);
  expect(()=>viewportSize({width:5000,height:3000},pdfLimits(true))).toThrow(/pixel/);
  const viewport={convertToPdfPoint:(x:number,y:number)=>[x/2+10,50-y/2]} as PageViewport;
  const placement=placementTransform(viewport,20,30,12,6,90);
  expect([placement.x,placement.y,placement.rotation]).toEqual([18.5,38,-90]);
  expect(placement.width).toBeCloseTo(6);
});

test("PDF admission rejects oversized source images and inline image content",async()=>{
  const doc=await pdfLib.PDFDocument.create();
  const page=doc.addPage();
  const contents=pdfLib.PDFName.of("Contents");
  const inspectPdf=async()=>processPdf({kind:"inspect",files:[new Blob([new Uint8Array(await doc.save())])],
    limits:pdfLimits(false),readOnly:true});
  page.node.set(contents,doc.context.register(doc.context.flateStream("BT (BI) Tj ET")));
  await expect(inspectPdf()).resolves.toMatchObject({counts:[1]});
  page.node.set(contents,doc.context.register(doc.context.flateStream("BI /W 1 /H 1 /BPC 8 /CS /G ID A EI")));
  await expect(inspectPdf()).rejects.toThrow(/inline image/);
  page.node.set(contents,doc.context.register(doc.context.flateStream("q Q")));
  const oversized=doc.context.stream("",{Type:"XObject",Subtype:"Image",Width:8000,Height:8000});
  const resource=doc.context.register(oversized);
  page.node.set(pdfLib.PDFName.of("Resources"),doc.context.obj({XObject:{Sample:resource}}));
  await expect(inspectPdf()).rejects.toThrow(/source pixel limit/);
  const subtype=pdfLib.PDFName.of("Subtype");
  oversized.dict.set(subtype,doc.context.register(pdfLib.PDFName.of("Image")));
  await expect(inspectPdf()).rejects.toThrow(/source pixel limit/);
  const form=doc.context.stream("BI /W 1 /H 1 /BPC 8 /CS /G ID A EI",{
    Type:"XObject",Subtype:doc.context.register(pdfLib.PDFName.of("Form")),
  });
  doc.context.assign(resource,form);
  await expect(inspectPdf()).rejects.toThrow(/inline image/);
});

test.each(["A4","Letter"] as const)("100-line %s invoice embeds the logo and paginates multilingual items",async paper=>{
  const descriptions=[
    "English re\u0301sume\u0301 and services", "Filipino Báhay at serbisyo", "Español pingüino y niño",
    "Français Île-de-France et œuvre", "Deutsch Straße, Größe und ändern", "Português São Paulo e revisão",
  ];
  const items=Array.from({length:100},(_,i)=>({
    description:`${i+1} ${descriptions[i%descriptions.length]} ${"detailed work description ".repeat(6)}`,
    quantity:"2",unitPrice:"1.2575",
  }));
  const result=await createInvoice({
    paper,invoiceNumber:"SYNTHETIC-100",issueDate:"2026-12-15",dueDate:"2027-01-15",
    issuer:"Équipe",client:"São Paulo",payment:"Test payment terms",note:"Synthetic",
    accent:"#115a60",currency:"PHP",items,tax:"10",
  },{
    pdfLib,
    logoBytes:fixture("alpha.png"),
  });
  expect(result.totals.total).toBe(27720n);
  expect(result.maxLinesPerRow).toBeGreaterThan(1);
  expect(result.pages.flatMap(meta=>meta.rowIds)).toHaveLength(100);
  expect(result.pages.filter(meta=>meta.summary)).toEqual([result.pages.at(-1)]);
  expect(result.missing(descriptions.join(" "))).toEqual([]);
  expect(result.missing("🧪 Ω \u202F 🧪")).toEqual(["🧪","Ω","\u202F"]);
  const pdf=await pdfLib.PDFDocument.load(result.bytes);
  expect(pdf.getPageCount()).toBe(result.pages.length);
  expect(pdf.getPageCount()).toBeGreaterThan(1);
  const [width,height]=paper==="A4"?[595.28,841.89]:[612,792];
  expect(pdf.getPages().every(page=>page.getWidth()===width&&page.getHeight()===height)).toBe(true);
  const fonts=pdf.context.enumerateIndirectObjects().map(([,object])=>object).filter((object):object is pdfLib.PDFDict=>
    object instanceof pdfLib.PDFDict && object.get(pdfLib.PDFName.of("Type"))?.toString()==="/Font");
  expect(fonts.map(font=>font.get(pdfLib.PDFName.of("BaseFont"))?.toString())).toEqual(["/Helvetica","/Helvetica-Bold"]);
  expect(fonts.every(font=>font.get(pdfLib.PDFName.of("Encoding"))?.toString()==="/WinAnsiEncoding" &&
    !font.has(pdfLib.PDFName.of("FontDescriptor")))).toBe(true);
});
