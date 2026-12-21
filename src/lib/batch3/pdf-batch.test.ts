import { expect, test } from "vitest";
import { checkPdfBatch, checkPdfOutputs } from "./pdf-batch";
import { MiB, zipEstimate } from "./files";

const sized=(size:number)=>({size}) as File;
test("PDF batch accepts exact desktop and mobile limits and rejects each excess",()=>{
  checkPdfBatch(Array(5).fill(sized(20*MiB)),[60,60,60,60,60],false);
  checkPdfBatch([sized(50*MiB),sized(50*MiB)],[150,150],false);
  checkPdfBatch([sized(25*MiB),sized(24*MiB),sized(MiB)],[50,50,50],true);
  expect(()=>checkPdfBatch(Array(6).fill(sized(1)),Array(6).fill(1),false)).toThrow();
  expect(()=>checkPdfBatch(Array(4).fill(sized(1)),Array(4).fill(1),true)).toThrow();
  expect(()=>checkPdfBatch([sized(50*MiB+1)],[1],false)).toThrow();
  expect(()=>checkPdfBatch([sized(25*MiB+1)],[1],true)).toThrow();
  expect(()=>checkPdfBatch([sized(50*MiB),sized(50*MiB),sized(1)],[1,1,1],false)).toThrow();
  expect(()=>checkPdfBatch([sized(25*MiB),sized(25*MiB),sized(1)],[1,1,1],true)).toThrow();
  expect(()=>checkPdfBatch([sized(1)],[301],false)).toThrow(/page count/);
  expect(()=>checkPdfBatch([sized(1)],[151],true)).toThrow(/page count/);
});

test("ZIP overhead is included in the retained output budget",()=>{
  const entries=[{name:"same.pdf",file:new Blob(["a"])},{name:"second.pdf",file:new Blob(["b"])}];
  const limit=zipEstimate(entries);
  expect(()=>checkPdfOutputs(entries,limit,true)).not.toThrow();
  expect(()=>checkPdfOutputs(entries,limit-1,true)).toThrow(/ZIP/);
  expect(()=>checkPdfOutputs(entries,2,false)).not.toThrow();
});
