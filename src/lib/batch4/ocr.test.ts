import { expect, test } from "vitest";
import { languages, ocrPixels, paragraphs, validRegion } from "./ocr";

test("OCR bounds reject empty, fractional and out-of-image regions",()=>{
  expect(validRegion({x:2,y:3,width:8,height:7},10,10)).toBe(true);
  for(const region of [{x:0,y:0,width:0,height:1},{x:1,y:0,width:10,height:1},{x:0.5,y:0,width:1,height:1}])
    expect(validRegion(region,10,10)).toBe(false);
  expect(ocrPixels(true).pixels).toBe(4e6);
  expect(ocrPixels(false).pixels).toBe(12e6);
  expect(Object.keys(languages)).toEqual(["eng","fil","spa","fra","deu","por"]);
});
test("paragraph reconstruction retains paragraph breaks",()=>{
  expect(paragraphs("First\nline.\n\nSecond\nline.")).toBe("First line.\n\nSecond line.");
});
