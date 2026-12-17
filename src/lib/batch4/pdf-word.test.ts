import { expect, test } from "vitest";
import { blockText, wordPageSize, wordDpis } from "./pdf-word";

test("Word dimensions use PDF points and reject unsupported sizes",()=>{
  expect(wordPageSize(595,842)).toEqual({width:11900,height:16840});
  for(const n of [0,35,1585,Infinity,NaN])expect(()=>wordPageSize(n,100)).toThrow();
  expect(wordDpis).toEqual([96,150,200]);
});
test("page breaks are retained only when requested",()=>{
  const blocks=[{text:"One",heading:true,page:1},{text:"Two",heading:false,page:2}];
  expect(blockText(blocks,true)).toBe("One\n\f\nTwo");
  expect(blockText(blocks,false)).toBe("One\nTwo");
});
