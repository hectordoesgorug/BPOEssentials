import { test, expect } from "vitest";
import { deflateSync } from "node:zlib";
import { PDFDocument, PDFName } from "pdf-lib";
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
          A: kind === "uri" ? { S: "URI", URI: "https://example.invalid" } :
            kind === "goto" ? { S: "GoTo", D: [page.ref, "Fit"] } : { S: "JavaScript", JS: "void(0)" } };
      page.node.set(key("Annots"), ctx.obj([ctx.register(ctx.obj(annotation))]));
    }
    if (["annotation", "uri", "goto", "outline"].includes(kind)) {
      await expect(inspect(doc)).rejects.toThrow(/cannot be preserved reliably/);
      await expect(inspect(doc, true)).resolves.toMatchObject({ counts: [1] });
    } else {
      const expected = kind === "script" ? /Executable/ : kind === "attachment" ? /Embedded/ : /forms/;
      await expect(inspect(doc, true)).rejects.toThrow(expected);
    }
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
