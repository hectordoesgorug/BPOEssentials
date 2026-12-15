import { extensionParts, portableName, uniqueOutputNames } from "./files";

export const ruleTypes = ["Prefix", "Suffix", "Find and replace", "Uppercase", "Lowercase", "Replace name", "Number"] as const;
export type Rule = { kind: typeof ruleTypes[number]; value: string; replacement: string };

export function renameFiles(files: File[], rules: Rule[], sort: "input" | "ascending" | "descending") {
  const arranged = [...files];
  if (sort !== "input") arranged.sort((a, b) => {
    const left = a.name.normalize("NFC").toUpperCase(), right = b.name.normalize("NFC").toUpperCase();
    return (left < right ? -1 : left > right ? 1 : 0) * (sort === "ascending" ? 1 : -1);
  });
  return uniqueOutputNames(arranged.map((file, index) => {
    const [base, extension] = extensionParts(portableName(file.name));
    let name = base;
    for (const rule of rules) {
      switch (rule.kind) {
        case "Prefix": name = rule.value + name; break;
        case "Suffix": name += rule.value; break;
        case "Find and replace": if (rule.value) name = name.replaceAll(rule.value, () => rule.replacement); break;
        case "Uppercase": name = name.toUpperCase(); break;
        case "Lowercase": name = name.toLowerCase(); break;
        case "Replace name": name = rule.value; break;
        case "Number": {
          const start = Number(rule.value), pad = Number(rule.replacement);
          if (!Number.isSafeInteger(start) || start < 0 || start > 999999 || !Number.isInteger(pad) || pad < 1 || pad > 12) {
            throw Error("Use a numbering start from 0 to 999999 and padding from 1 to 12.");
          }
          name += "-" + String(start + index).padStart(pad, "0");
          break;
        }
      }
    }
    return { name: portableName(name || "file") + extension, file };
  }));
}
