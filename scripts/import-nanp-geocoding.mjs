import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";

// Run manually with the pinned upstream file as the first argument.
const source = readFileSync(process.argv[2]);
const sha = createHash("sha256").update(source).digest("hex");
if (sha !== "c19641bcd99f823989f35c546afdd9d6d1a203318819260b9d87b37be789db42")
  throw Error("Unexpected upstream bytes.");
const rows = source.toString("utf8").split(/\r?\n/).filter(line => line && !line.startsWith("#"));
if (rows.length !== 32498 || rows.some(line => !/^1\d+\|.+$/u.test(line))) throw Error("Unexpected prefix data.");
const comments = source.toString("utf8").split(/\r?\n/).filter(line => line.startsWith("#"))
  .map(line => "//" + line.slice(1)).join("\n");
writeFileSync("src/lib/batch2/nanp-prefixes.ts",
  comments + "\n// See THIRD_PARTY_NOTICES.md.\n" +
  "// Generated from libphonenumber 15ae408750dccae67aad8a4ecae13a014da7d3d2.\n" +
  "const prefixes: string[] = " + JSON.stringify(rows) + ";\nexport default prefixes;\n");
