import { expect, test } from "vitest";
import { convertUnit, convertBase, families, formatNumber, type Family } from "./units";
import { styles, stylize } from "./stylize";
import { generateLorem } from "./lorem";
import { fromHex, hex, harmony, scale, steps, cssName, representations, ink } from "./color";
import { inlineMarkdown, parseMarkdown, plainMarkdown, safeUrl } from "./markdown";

test.each([
  ["Length",1,"mi","ft",5280],["Area",1,"ac","m²",4046.8564224],
  ["Volume",1,"gal US","L",3.785411784],["Mass",1,"lb","kg",.45359237],
  ["Temperature",32,"°F","°C",0],["Temperature",0,"K","°R",0],
  ["Speed",1,"m/s","km/h",3.6],["Time",1,"year (avg)","day",365.25],
  ["Data Size",1,"KiB","KB",1.024],["Data Rate",1,"MB/s","Mbps",8],
  ["CSS Units",2,"rem","px",32]
] as const)("converts %s reference values", (family,n,from,to,expected)=>{
  expect(convertUnit(family,n,from,to)).toBeCloseTo(expected,9);
  expect(convertUnit(family,expected,to,from)).toBeCloseTo(n,9);
});
test("all unit pairs round trip and reject invalid values",()=>{
  for(const family of Object.keys(families) as Family[]){
    for(const [unit] of families[family]){
      const base=families[family][0][0];
      const converted=convertUnit(family,10,base,unit);
      expect(convertUnit(family,converted,unit,base)).toBeCloseTo(10,7);
    }
  }
  expect(()=>convertUnit("Temperature",-274,"°C","K")).toThrow();
  expect(()=>convertUnit("Length",Infinity,"m","ft")).toThrow();
  expect(()=>convertUnit("CSS Units",1,"rem","px",0)).toThrow();
  expect(formatNumber(1e-12)).toBe("1e-12");
});
test("base conversion is exact and validates input",()=>{
  const n="f".repeat(1000);
  expect(convertBase(n,16).find(([b])=>b===16)?.[1]).toBe(n);
  expect(convertBase("-255",10)[3][1]).toBe("-ff");
  for(const input of ["2","1.1","","1e+4"])expect(()=>convertBase(input,2)).toThrow();
});
test("Unicode styles preserve unsupported characters and special mappings",()=>{
  expect(styles).toHaveLength(28);
  for(const style of styles)expect(stylize("Ab9 👩‍💻\n",style).length).toBeGreaterThan(0);
  expect(stylize("h", "Italic")).toBe("ℎ");
  expect(stylize("CH", "Double-struck")).toBe("ℂℍ");
  expect(stylize("a🙂", "Bold")).toBe("𝐚🙂");
  expect(stylize("a\nb", "Underline")).toBe("a\u0332\nb\u0332");
});
test("lorem counts, opening, wrapping and limits",()=>{
  expect(generateLorem("Paragraphs",3,true,42,true).match(/<p>/g)).toHaveLength(3);
  expect(generateLorem("Sentences",4,true,42).split(".").filter(Boolean)).toHaveLength(4);
  expect(generateLorem("Words",10,true,42).split(" ")).toHaveLength(10);
  expect(generateLorem("Paragraphs",3,true,42)).toMatch(/^Lorem ipsum dolor sit amet/);
  expect(generateLorem("Words",2001,true,1)).toBe("");
  expect(generateLorem("Words",10,false,1)).not.toBe(generateLorem("Words",10,false,2));
});
test("color conversion, alpha and generated scales",()=>{
  expect(ink(fromHex("#969696")!)).toBe("#000000");
  expect(ink(fromHex("#555555")!)).toBe("#ffffff");
  expect(ink(fromHex("#0000ff")!)).toBe("#ffffff");
  const c=fromHex("#7b9cff80")!;
  expect(hex(c,true)).toBe("#7b9cff80");
  expect(fromHex("invalid")).toBeUndefined();
  expect(representations(c).RGB).toMatch(/^rgba/);
  expect(harmony(c,"Complementary")[1].h).toBeCloseTo((c.h+180)%360);
  expect(scale(c)).toHaveLength(steps.length);
  expect(scale(c).every((v,i,a)=>!i||v.l<=a[i-1].l)).toBe(true);
  expect(cssName("brand-blue")).toBe(true);
  expect(cssName("x; color:red")).toBe(false);
});
test("Markdown blocks and inline syntax render to plain text",()=>{
  const source="# Heading {#intro}\n\n> Quote\n\n- [x] Done\n- [ ] Open\n\n| A | B |\n| --- | --- |\n| x | y |\n\n```js\ncode\n```\n\nTerm\n: Definition\n\nText[^1] ==hi== H~2~O X^2^ ++under++ ~~gone~~ :joy:\n\n[^1]: Footnote";
  expect(parseMarkdown(source).map(b=>b.kind)).toEqual(["heading","quote","list","table","code","definition","paragraph","footnote"]);
  expect(parseMarkdown(source)[0].id).toBe("intro");
  expect(plainMarkdown(source)).toContain("Text[1] hi H2O X2 under gone 😂");
  expect(inlineMarkdown("***both*** <u>under</u>").filter(p=>p.kind!=="text").map(p=>p.kind)).toEqual(["bold-italic","underline"]);
});
test("unsafe URLs and incomplete markup stay inert",()=>{
  for(const url of ["javascript:alert(1)","data:text/html,hi","//evil.test","https://example.com/\nfoo"])expect(safeUrl(url)).toBeUndefined();
  expect(safeUrl("https://example.com")).toBe("https://example.com");
  expect(plainMarkdown("<script>alert(1)</script> **unfinished")).toContain("<script>");
  expect(inlineMarkdown("![alt](https://example.com/x)")[0].kind).toBe("image");
});
