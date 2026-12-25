import { copyFile, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { stdout } from "node:process";
import { deploymentHeaders, cloudflareHeaders } from "../src/lib/deployment-security.ts";

const output = "out";
const files = await readdir(output, { recursive: true, withFileTypes: true });
// Next.js 16.5.1 emits nested segment payloads on Windows while its browser
// router requests dotted paths. Keep equivalent aliases; Linux needs none.
for (const file of files) {
  if (!file.isFile() || !file.name.endsWith(".txt")) continue;
  const source = join(file.parentPath, file.name);
  const parts = relative(output, source).split(sep);
  const index = parts.findIndex(part => part.startsWith("__next."));
  if (index < 0 || index === parts.length - 1) continue;
  const alias = join(output, ...parts.slice(0, index), parts.slice(index).join("."));
  let existing;
  try { existing = await readFile(alias); } catch (error) { if (error.code !== "ENOENT") throw error; }
  if (existing && !existing.equals(await readFile(source))) throw Error("Conflicting RSC segment: " + alias);
  if (!existing) await copyFile(source, alias);
}
const headers = cloudflareHeaders(deploymentHeaders(true));
const rules = headers.split("\n\n").filter(Boolean);
if (rules.length > 100 || headers.split("\n").some(line => line.length > 2000)) throw Error("Header limits exceeded");
await writeFile(join(output, "_headers"), headers, "utf8");

const pages = (await readdir("src/app", { recursive: true, withFileTypes: true }))
  .filter(file => file.isFile() && file.name === "page.tsx");
for (const page of pages) await stat(join(output, relative("src/app", page.parentPath), "index.html"));
for (const asset of ["404.html", "_headers", "batch-3-pdf/pdf.worker.min.mjs", "batch-4-ocr/worker.min.js",
  "data/eff-large-wordlist.txt", "third-party-notices.txt", "mark.svg",
  ...["eng","fil","spa","fra","deu","por"].map(language => "batch-4-ocr/" + language + ".traineddata.gz")]) {
  if (!(await stat(join(output, asset))).isFile()) throw Error("Missing export asset: " + asset);
}
const exported = (await readdir(output, { recursive: true, withFileTypes: true })).filter(file => file.isFile());
if (exported.length > 20000) throw Error("Cloudflare Free asset count exceeded");
for (const file of exported) if ((await stat(join(file.parentPath, file.name))).size > 25 * 1024 * 1024) throw Error("Cloudflare asset size exceeded: " + file.name);
stdout.write("Cloudflare static export: " + pages.length + " routes, " + rules.length + " header rules, " + exported.length + " files.\n");
