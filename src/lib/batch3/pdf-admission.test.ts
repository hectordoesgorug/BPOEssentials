import { test, expect } from "vitest";
import { deflateSync } from "node:zlib";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFString } from "pdf-lib";
import { pdfLimits, processPdf } from "./pdf-core";

const key = PDFName.of;
async function inspect(doc: PDFDocument, readOnly = false) {
  return processPdf({ kind: "inspect", files: [new Blob([new Uint8Array(await doc.save())])], limits: pdfLimits(false), readOnly });
}

test("static annotations and navigation are distinguished from scripts and attachments", async () => {
  for (const kind of ["annotation", "uri", "goto", "outline", "script", "attachment", "form"] as const) {
    const doc = await PDFDocument.create();
    const page = doc.addPage();
    const ctx = doc.context;
    if (kind === "outline") doc.catalog.set(key("Outlines"), ctx.register(ctx.obj({ Type: "Outlines", Count: 0 })));
    else {
      const annotation = kind === "annotation" ? { Type: "Annot", Subtype: "Text", Rect: [0, 0, 20, 20] } :
        kind === "attachment" ? { Type: "Annot", Subtype: "FileAttachment", Rect: [0, 0, 20, 20] } :
        kind === "form" ? { Type: "Annot", Subtype: "Widget", FT: "Tx", Rect: [0, 0, 20, 20] } :
        { Type: "Annot", Subtype: "Link", Rect: [0, 0, 20, 20],
          A: kind === "uri" ? { S: "URI", URI: PDFString.of("https://example.invalid") } :
            kind === "goto" ? { S: "GoTo", D: [page.ref, "Fit"] } : { S: "JavaScript", JS: "void(0)" } };
      page.node.set(key("Annots"), ctx.obj([ctx.register(ctx.obj(annotation))]));
    }
    if(kind==="uri"){
      page.drawText("Synthetic linked document");
      await expect(inspect(doc)).resolves.toMatchObject({counts:[1]});
      const source=new Blob([new Uint8Array(await doc.save())]);
      const output=await processPdf({kind:"copy",files:[source],limits:pdfLimits(false),groups:[[{document:0,pages:[0]}]]});
      const reopened=await PDFDocument.load(await output.files[0].arrayBuffer());
      const annotations=reopened.getPage(0).node.lookup(key("Annots")) as PDFArray;
      const link=annotations.lookup(0) as PDFDict;
      expect(link.lookup(key("A"))?.toString()).toContain("example.invalid");
      expect(reopened.getPage(0).node.lookup(key("Contents"))).toBeDefined();
      const signed=await processPdf({kind:"sign",files:[source],limits:pdfLimits(false),images:[],placements:[]});
      const signedDoc=await PDFDocument.load(await signed.files[0].arrayBuffer());
      expect(signedDoc.getPage(0).node.lookup(key("Annots"))).toBeDefined();
    } else if (["annotation", "goto", "outline"].includes(kind)) {
      await expect(inspect(doc)).rejects.toThrow(/cannot be preserved reliably/);
      await expect(inspect(doc, true)).resolves.toMatchObject({ counts: [1] });
    } else {
      const expected = kind === "script" ? /Executable/ : kind === "attachment" ? /Embedded/ : /forms/;
      await expect(inspect(doc, true)).rejects.toThrow(expected);
    }
  }
});

test("web links reject unsafe schemes and additional actions",async()=>{
  for(const uri of ["javascript:alert(1)","file:///tmp/a","https://user@example.invalid","https://example.invalid/ bad"]){
    const doc=await PDFDocument.create(),page=doc.addPage(),ctx=doc.context;
    page.node.set(key("Annots"),ctx.obj([ctx.register(ctx.obj({Type:"Annot",Subtype:"Link",Rect:[0,0,20,20],A:{S:"URI",URI:PDFString.of(uri)}}))]));
    await expect(inspect(doc)).rejects.toThrow(/cannot be preserved reliably/);
  }
});

test("embedded files and document JavaScript remain rejected", async () => {
  const attachment = await PDFDocument.create();
  attachment.addPage();
  await attachment.attach(new TextEncoder().encode("synthetic"), "sample.txt");
  await expect(inspect(attachment, true)).rejects.toThrow(/Embedded/);
  const script = await PDFDocument.create();
  script.addPage();
  script.addJavaScript("sample", "void(0)");
  await expect(inspect(script, true)).rejects.toThrow(/Executable|scripts|automatic/);
});

test("decoded inspection counts a shared stream once and rejects distinct streams over 32 MiB", async () => {
  const doc = await PDFDocument.create();
  const first = doc.addPage(), second = doc.addPage();
  const ctx = doc.context;
  const stream = (size: number) => ctx.register(ctx.stream(new Uint8Array(deflateSync(Buffer.alloc(size, 32))), { Filter: "FlateDecode" }));
  const shared = stream(17 * 1024 * 1024);
  first.node.set(key("Contents"), shared);
  second.node.set(key("Contents"), shared);
  await expect(inspect(doc, true)).resolves.toMatchObject({ counts: [2] });
  second.node.set(key("Contents"), stream(16 * 1024 * 1024));
  await expect(inspect(doc, true)).rejects.toThrow(/Decoded PDF page content exceeds/);
}, 30000);
