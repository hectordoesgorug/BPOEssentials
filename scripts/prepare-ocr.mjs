import { copyFile, mkdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const dest="public/batch-4-ocr";
const models=JSON.parse((await readFile("assets/ocr/manifest.json","utf8")).replace(/^\uFEFF/,""));
const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
await mkdir(dest,{recursive:true});
for(const model of models){
  const name=model.lang+".traineddata.gz",bytes=await readFile(join("assets/ocr",name)),raw=gunzipSync(bytes);
  if(hash(bytes)!==model.gzipSha256||hash(raw)!==model.sha256||raw.length!==model.rawBytes)throw Error("Invalid OCR model: "+name);
  await copyFile(join("assets/ocr",name),join(dest,name));
}
const runtime=[
  ["node_modules/tesseract.js/dist/worker.min.js","worker.min.js"],
  ...["lstm","simd-lstm","relaxedsimd-lstm"].map(v=>["node_modules/tesseract.js-core/tesseract-core-"+v+".wasm.js","tesseract-core-"+v+".wasm.js"]),
  ["node_modules/tesseract.js/LICENSE.md","LICENSE-tesseract"],
  ["node_modules/tesseract.js-core/LICENSE","LICENSE-core"],
  ["assets/ocr/LICENSE","LICENSE-models"],
];
for(const [source,target] of runtime){
  if(target.endsWith(".js")){
    const bytes=await readFile(source);
    const expected=JSON.parse((await readFile("assets/ocr/runtime-hashes.json","utf8")).replace(/^\uFEFF/,""))[target];
    if(hash(bytes)!==expected)throw Error("Invalid OCR runtime: "+target);
  }
  await copyFile(source,join(dest,target));
}
