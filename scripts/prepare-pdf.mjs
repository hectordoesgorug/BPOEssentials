import { copyFile, mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";

const source = "node_modules/pdfjs-dist";
const destination = "public/batch-3-pdf";
async function ship(from, to, files) {
  await mkdir(join(destination,to),{recursive:true});
  await Promise.all(files.map(file=>copyFile(join(source,from,file),join(destination,to,file))));
}
// Keep the worker and data files version-matched to the imported display library.
await ship("build","",["pdf.worker.min.mjs"]);
await ship("","",["LICENSE"]);
await ship("wasm","decoder",["openjpeg_nowasm_fallback.js","LICENSE_OPENJPEG","LICENSE_PDFJS_OPENJPEG",
  "jbig2_nowasm_fallback.js","LICENSE_JBIG2","LICENSE_PDFJS_JBIG2"]);
await ship("cmaps","cmaps",await readdir(join(source,"cmaps")));
await ship("iccs","iccs",await readdir(join(source,"iccs")));
// PDF.js uses the browser's system fallback for unembedded standard sans fonts.
// The packaged Foxit substitutes cover the remaining standard-font data.
await ship("standard_fonts","standard_fonts",(await readdir(join(source,"standard_fonts")))
  .filter(file=>file.endsWith(".pfb")||file==="LICENSE_FOXIT"));
