import { portableName } from "../batch3/files";

// EVRY v1: magic(4), version(1), algorithm(1), salt(16), IV(12),
// ciphertext length(4, big endian). The complete header is GCM AAD.
const magic = new Uint8Array([69, 86, 82, 89]);
export const headerSize = 38;
export const fileLimit = 20 * 1024 ** 2;
export const textLimit = 1024 ** 2;
const nameLimit = 1024;
const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });

export function cryptoAvailable() {
  return typeof globalThis.crypto?.getRandomValues === "function" && !!globalThis.crypto?.subtle;
}

async function key(password: string, salt: Uint8Array<ArrayBuffer>) {
  if (!cryptoAvailable()) throw Error("Web Crypto is unavailable in this browser context.");
  if (!password) throw Error("Enter a password.");
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 },
    material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function encrypt(data: Uint8Array, password: string, name = "", limit = fileLimit) {
  if (!cryptoAvailable()) throw Error("Web Crypto is unavailable in this browser context.");
  if (data.length > limit) throw Error("Input exceeds the size limit.");
  const filename = encoder.encode(name);
  if (filename.length > nameLimit) throw Error("Filename is too long.");
  const payload = new Uint8Array(2 + filename.length + data.length);
  new DataView(payload.buffer).setUint16(0, filename.length);
  payload.set(filename, 2);
  payload.set(data, 2 + filename.length);
  const header = new Uint8Array(headerSize);
  header.set(magic); header[4] = 1; header[5] = 1;
  crypto.getRandomValues(header.subarray(6, 22));
  crypto.getRandomValues(header.subarray(22, 34));
  new DataView(header.buffer).setUint32(34, payload.length + 16);
  const derived = await key(password, header.slice(6, 22));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({
    name: "AES-GCM", iv: header.slice(22, 34), additionalData: header, tagLength: 128
  }, derived, payload));
  const result = new Uint8Array(headerSize + ciphertext.length);
  result.set(header); result.set(ciphertext, headerSize);
  return result;
}

export function validateContainer(bytes: Uint8Array, limit = fileLimit) {
  if (bytes.length < headerSize + 18 || bytes.length > headerSize + 18 + nameLimit + limit ||
      !magic.every((b, i) => bytes[i] === b)) throw Error("Invalid encrypted container.");
  if (bytes[4] !== 1 || bytes[5] !== 1) throw Error("Unsupported encrypted format.");
  if (new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(34) !== bytes.length - headerSize)
    throw Error("Invalid encrypted length.");
}

export async function decrypt(input: Uint8Array, password: string, limit = fileLimit) {
  validateContainer(input, limit);
  const bytes = new Uint8Array(input);
  const header = bytes.slice(0, headerSize);
  const derived = await key(password, header.slice(6, 22));
  let payload: Uint8Array;
  try {
    payload = new Uint8Array(await crypto.subtle.decrypt({
      name: "AES-GCM", iv: header.slice(22, 34), additionalData: header, tagLength: 128
    }, derived, bytes.slice(headerSize)));
  } catch { throw Error("Incorrect password or damaged encrypted file."); }
  const length = new DataView(payload.buffer).getUint16(0);
  if (length > nameLimit || length + 2 > payload.length || payload.length - 2 - length > limit)
    throw Error("Invalid encrypted payload.");
  let name: string;
  try { name = decoder.decode(payload.subarray(2, 2 + length)); }
  catch { throw Error("Invalid filename metadata."); }
  return { name: name ? portableName(name).slice(0, 240) : "", data: payload.slice(2 + length) };
}

export function toBase64(bytes: Uint8Array) {
  let result = "";
  for (let i = 0; i < bytes.length; i += 8192) result += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(result);
}

export function fromBase64(value: string) {
  if (value.length > Math.ceil((textLimit + headerSize + 18 + nameLimit) / 3) * 4 ||
      !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value) || !value)
    throw Error("Enter valid Base64 encrypted text.");
  const bytes = Uint8Array.from(atob(value), c => c.charCodeAt(0));
  if (toBase64(bytes) !== value) throw Error("Invalid Base64 encoding.");
  validateContainer(bytes, textLimit);
  return bytes;
}

export function decodeText(bytes: Uint8Array) { return decoder.decode(bytes); }
