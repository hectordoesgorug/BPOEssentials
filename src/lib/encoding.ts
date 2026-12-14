export type Operation = "Encode" | "Decode";
export type UriMode = "Component" | "Complete URI";

function failure(error: string) {
  return { output: "", error };
}

const invalidUnicode = "Cannot encode an unpaired surrogate. Check the source text for incomplete characters.";

export function convertBase64(source: string, operation: Operation) {
  if (operation === "Encode") {
    if (!source.isWellFormed()) return failure(invalidUnicode);
    const bytes = new TextEncoder().encode(source);
    let binary = "";
    for (let i = 0; i < bytes.length; i += 8192) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    }
    return { output: btoa(binary), error: "" };
  }

  const encoded = source.replace(/[ \t-\r]/g, "");
  if (encoded.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(encoded)) {
    return failure("Invalid Base64. Check the alphabet, length and trailing = padding.");
  }
  const binary = atob(encoded);
  // Re-encoding catches nonzero unused bits accepted by forgiving decoders.
  if (btoa(binary) !== encoded) return failure("Invalid Base64. Check the final character and padding bits.");
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  try {
    const output = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
    return { output, error: "" };
  } catch {
    return failure("Decoded bytes are not valid UTF-8 text.");
  }
}

export function convertUri(source: string, operation: Operation, mode: UriMode) {
  const component = mode === "Component";
  const transform = operation === "Encode"
    ? (component ? encodeURIComponent : encodeURI)
    : (component ? decodeURIComponent : decodeURI);
  try {
    return { output: transform(source), error: "" };
  } catch {
    return failure(operation === "Encode" ? invalidUnicode :
      "Cannot decode this text. Check percent escapes and UTF-8 byte sequences.");
  }
}
