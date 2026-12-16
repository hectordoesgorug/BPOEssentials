import type { ImageFormat } from "./files";
const text = (b: Uint8Array, start: number, length: number) => String.fromCharCode(...b.subarray(start, start + length));
const bad = () => { throw Error("Malformed or truncated image"); };
const animation = () => { throw Error("Animated images are unsupported"); };
const requireBytes = (condition: boolean) => { if (!condition) bad(); };

export function inspect(b: Uint8Array, { side = 8192, pixels = 24e6 } = {}) {
  requireBytes(b.length >= 12);
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const a = (i: number) => d.getUint16(i);
  const le = (i: number) => d.getUint16(i, true);
  const n = (i: number) => d.getUint32(i);
  const nl = (i: number) => d.getUint32(i, true);
  const tag = (i: number) => text(b, i, 4);
  let w = 0, h = 0, mime: ImageFormat, orientation = 1, foundExif = false;
  const metadata = [];
  const png = b[0] === 137 && text(b, 1, 7) === "PNG\r\n\x1a\n";
  if (png) {
    mime = "image/png";
    requireBytes(b.length >= 45 && tag(12) === "IHDR" && n(8) === 13);
    [w, h] = [n(16), n(20)];
    let end = false, data = false;
    for (let i = 8; i + 12 <= b.length;) {
      const size = n(i), type = tag(i + 4);
      requireBytes(size <= b.length - i - 12);
      if (["acTL", "fcTL", "fdAT"].includes(type)) animation();
      if (["iCCP", "eXIf", "iTXt", "tEXt", "zTXt"].includes(type)) metadata.push(type);
      if (type === "IDAT") data = true;
      i += size + 12;
      if (type === "IEND") { end = i === b.length && size === 0; break; }
    }
    requireBytes(end && data);
  } else if (a(0) === 0xffd8) {
    mime = "image/jpeg";
    requireBytes(a(b.length - 2) === 0xffd9);
    let scan = false;
    for (let i = 2; i + 4 <= b.length;) {
      requireBytes(b[i++] === 255);
      while (b[i] === 255) i++;
      const m = b[i++];
      const size = a(i);
      requireBytes(size >= 2 && i + size <= b.length);
      if ([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(m)) {
        requireBytes(size >= 8); [w,h] = [a(i + 5), a(i + 3)];
      }
      const data = i + 2;
      if (m === 0xe1 && size >= 8 && text(b, data, 6) === "Exif\0\0") {
        requireBytes(!foundExif);
        foundExif = true;
        metadata.push("EXIF");
        const base = data + 6, end = i + size;
        const order = text(b, base, 2);
        requireBytes(base + 8 <= end && (order === "II" || order === "MM"));
        const little = order === "II";
        requireBytes(d.getUint16(base + 2, little) === 42);
        const dir = base + d.getUint32(base + 4, little);
        requireBytes(dir >= base + 8 && dir + 2 <= end);
        const count = d.getUint16(dir, little);
        requireBytes(dir + 2 + count * 12 + 4 <= end);
        let foundOrientation = false;
        for (let j = dir + 2; j < dir + 2 + count * 12; j += 12) {
          const exifTag = d.getUint16(j, little);
          if (exifTag === 274) {
            requireBytes(!foundOrientation && d.getUint16(j + 2, little) === 3 && d.getUint32(j + 4, little) === 1);
            foundOrientation = true;
            orientation = d.getUint16(j + 8, little);
          }
          if (exifTag === 34853) metadata.push("GPS");
        }
      }
      if (m === 0xe1 && text(b, data, Math.min(29, size - 2)).startsWith("http://ns.adobe.com/xap/")) metadata.push("XMP");
      if (m === 0xe2 && size >= 14 && text(b, data, 12) === "ICC_PROFILE\0") metadata.push("ICC");
      if (m === 0xed) metadata.push("APP13/IPTC");
      if (m === 0xda) { scan = true; break; }
      i += size;
    }
    requireBytes(scan && orientation >= 1 && orientation <= 8);
  } else if (tag(0) === "RIFF" && tag(8) === "WEBP") {
    mime = "image/webp";
    requireBytes(nl(4) + 8 === b.length);
    const u24 = (i: number) => b[i] + (b[i+1] << 8) + (b[i+2] << 16);
    let picture = false, cursor = 12;
    for (; cursor + 8 <= b.length;) {
      const type = tag(cursor), size = nl(cursor + 4), i = cursor + 8;
      requireBytes(i + size + (size % 2) <= b.length);
      if (type === "ANIM" || type === "ANMF") animation();
      if (type === "VP8X") {
        requireBytes(size === 10 && cursor === 12);
        if (b[i] & 2) animation();
        [w,h] = [1 + u24(i + 4), 1 + u24(i + 7)];
      }
      if (type === "VP8 " || type === "VP8L") {
        requireBytes(!picture);
        picture = true;
        let iw, ih;
        if (type === "VP8 ") {
          requireBytes(size >= 10 && text(b, i + 3, 3) === "\x9d\x01\x2a");
          [iw,ih] = [le(i + 6) & 0x3fff, le(i + 8) & 0x3fff];
        } else {
          requireBytes(size >= 5 && b[i] === 47);
          const v = nl(i + 1);
          [iw,ih] = [(v & 0x3fff) + 1, ((v >>> 14) & 0x3fff) + 1];
        }
        requireBytes(w === 0 || (w === iw && h === ih));
        [w,h] = [iw,ih];
      }
      if (["ICCP", "EXIF", "XMP "].includes(type)) metadata.push(type.trim());
      cursor = i + size + (size % 2);
    }
    requireBytes(picture && cursor === b.length);
  } else throw Error("Unsupported image signature");
  if (!(w > 0 && h > 0) || w > side || h > side || w * h > pixels) throw Error("Image dimensions exceed limit");
  return { mime, w, h, orientation, metadata,
    earlyXmp: foundExif && metadata.indexOf("XMP") >= 0 && metadata.indexOf("XMP") < metadata.indexOf("EXIF") };
}
