export const MiB = 1024 ** 2;
export const imageFormats = ["image/jpeg", "image/png", "image/webp"] as const;
export type ImageFormat = typeof imageFormats[number];

export function sizeChange(original:number, output:number) {
  if(!Number.isFinite(original)||original<=0||!Number.isFinite(output)||output<0)throw Error("Invalid file sizes.");
  return { percent:(original-output)/original*100, direction:output<original?"smaller":output>original?"larger":"unchanged" } as const;
}

export function mobileLayout() {
  return window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
}

export function checkFiles(files: readonly Blob[], count: number, each: number, total: number, allowEmpty = false) {
  if (!files.length || files.length > count) throw Error("Select between 1 and " + count + " files.");
  if (files.some(file => file.size > each || (!allowEmpty && !file.size))) throw Error("A file is empty or exceeds the input limit.");
  if (files.reduce((sum, file) => sum + file.size, 0) > total) throw Error("Combined input exceeds the limit.");
}

export function portableName(value: string) {
  // Portable filenames cannot contain ASCII controls.
  // eslint-disable-next-line no-control-regex
  let name = value.normalize("NFC").replace(/[\u0000-\u001f\u007f<>:"/\\|?*\u202a-\u202e\u2066-\u2069]/gu, "_");
  name = name.trim().replace(/^\.+(?=\.)|[. ]+$/gu, "");
  if (!name || name === ".") name = "file";
  if (/^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\s*\.|$)/iu.test(name)) name = "_" + name;
  return name;
}

export function extensionParts(name: string): [string, string] {
  const compound = /\.(?:tar\.(?:gz|bz2|xz|zst))$/iu.exec(name);
  const dot = compound && compound.index > 0 ? compound.index : name.lastIndexOf(".");
  return dot > 0 && dot < name.length - 1 ? [name.slice(0, dot), name.slice(dot)] : [name, ""];
}

const utf8 = new TextEncoder();
export function numbered(stem: string, suffix: string, ext: string) {
  let remaining = 240 - utf8.encode(ext + suffix).length;
  if (remaining < 1) throw Error("The file extension is too long for portable export.");
  let fit = "";
  for (const char of stem) {
    remaining -= utf8.encode(char).length;
    if (remaining < 0) break;
    fit += char;
  }
  return portableName(fit + suffix + ext);
}

export type OutputFile = { name: string; file: Blob };
export function uniqueOutputNames<T extends OutputFile>(files: T[]): T[] {
  const used = new Set<string>();
  return files.map(entry => {
    const [stem, ext] = extensionParts(portableName(entry.name));
    let index = 1, name = numbered(stem, "", ext);
    while (used.has(name.toUpperCase())) name = numbered(stem, " (" + ++index + ")", ext);
    used.add(name.toUpperCase());
    return { ...entry, name };
  });
}

export function imageExtension(type: ImageFormat) {
  return type === "image/jpeg" ? "jpg" : type.slice(6);
}

export function downloadFile({ name, file }: OutputFile) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.hidden = true;
  document.body.append(anchor);
  try { anchor.click(); }
  finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
}

export function zipEstimate(entries:readonly OutputFile[]){
  return entries.reduce((sum, entry) => sum + entry.file.size + 128 + 2 * utf8.encode(entry.name).length, 22);
}

export async function storeZip(entries: OutputFile[], limit: number, signal: AbortSignal, progress?: (message: string) => void) {
  const estimated = zipEstimate(uniqueOutputNames(entries));
  if (!entries.length || estimated > limit) throw Error("The ZIP exceeds the output limit.");
  const { Zip, ZipPassThrough } = await import("fflate");
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let failure: Error | null = null;
  let bytes = 0;
  const zip = new Zip((error, chunk) => {
    if (error) { failure = error; return; }
    bytes += chunk.byteLength;
    if (bytes > limit) failure = Error("The ZIP exceeds the output limit.");
    else chunks.push(new Uint8Array(chunk));
  });
  try {
    for (const [index, { name, file }] of uniqueOutputNames(entries).entries()) {
      signal.throwIfAborted();
      const entry = new ZipPassThrough(name);
      zip.add(entry);
      const reader = file.stream().getReader();
      try {
        while (true) {
          signal.throwIfAborted();
          const { done, value } = await reader.read();
          entry.push(value ?? new Uint8Array(), done);
          if (failure) throw failure;
          if (done) break;
        }
      } finally {
        await reader.cancel();
      }
      progress?.("Archived " + (index + 1) + " of " + entries.length);
      await new Promise<void>(resolve => setTimeout(resolve, 0));
    }
    signal.throwIfAborted();
    zip.end();
    if (failure) throw failure;
    return new Blob(chunks, { type: "application/zip" });
  } finally { zip.terminate(); }
}
