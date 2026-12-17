export type QrType = "Text" | "URL" | "Wi-Fi" | "Email" | "Telephone";
export type QrLevel = "L" | "M" | "Q" | "H";
export type QrFields = { text: string; url: string; ssid: string; password: string; security: string; hidden: boolean; email: string; subject: string; body: string; telephone: string };
export const emptyQrFields: QrFields = { text: "", url: "", ssid: "", password: "", security: "WPA", hidden: false, email: "", subject: "", body: "", telephone: "" };
export function safeWebUrl(value: string) {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
export function qrPayload(type: QrType, f: QrFields) {
  if (type === "Text") { if (!f.text.trim()) throw Error("Enter text."); return f.text; }
  if (type === "URL") { const url = safeWebUrl(f.url.trim()); if (!url) throw Error("Enter a valid HTTP or HTTPS URL."); return url; }
  if (type === "Wi-Fi") {
    if (!f.ssid || (f.security !== "nopass" && !f.password)) throw Error("Enter a network name and the required password.");
    if (!["WPA", "WEP", "nopass"].includes(f.security)) throw Error("Choose a supported security type.");
    const escape = (s: string) => s.replace(/[\\;,:"]/g, "\\$&");
    return "WIFI:T:" + f.security + ";S:" + escape(f.ssid) + ";" +
      (f.security === "nopass" ? "" : "P:" + escape(f.password) + ";") + (f.hidden ? "H:true;" : "") + ";";
  }
  if (type === "Email") {
    const address = f.email.trim();
    if (!/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(address)) throw Error("Enter a valid email address.");
    const query = new URLSearchParams();
    if (f.subject) query.set("subject", f.subject);
    if (f.body) query.set("body", f.body);
    return "mailto:" + encodeURIComponent(address).replace("%40", "@") + (query.size ? "?" + query.toString().replace(/\+/g, "%20") : "");
  }
  const phone = f.telephone.trim();
  if (!/^\+?[\d ()-]{3,30}$/.test(phone) || !/\d/.test(phone)) throw Error("Enter a valid telephone number.");
  return "tel:" + phone.replace(/[ ()-]/g, "");
}

export type QrMatrix = boolean[][];
export async function encodeQr(payload: string, level: QrLevel): Promise<QrMatrix> {
  if (new TextEncoder().encode(payload).length > 2953) throw Error("The content exceeds QR capacity.");
  const { default: factory } = await import("qrcode-generator");
  factory.stringToBytes = value => Array.from(new TextEncoder().encode(value));
  try {
    const qr = factory(0, level); qr.addData(payload, "Byte"); qr.make();
    return Array.from({ length: qr.getModuleCount() }, (_, row) =>
      Array.from({ length: qr.getModuleCount() }, (_, col) => qr.isDark(row, col)));
  } catch { throw Error("The content exceeds QR capacity at this error correction level."); }
}
export function qrGeometry(matrix: QrMatrix, quiet: number) {
  if (!Number.isInteger(quiet) || quiet < 4 || quiet > 12) throw Error("Quiet zone must be 4–12 modules.");
  const size = matrix.length + quiet * 2;
  const path = matrix.flatMap((row, y) => row.flatMap((dark, x) => dark ? ["M" + (x + quiet) + " " + (y + quiet) + "h1v1h-1z"] : [])).join("");
  return { size, path };
}
export function validColor(color: string) { return /^#[0-9a-f]{6}$/i.test(color); }
export function qrLuminance(color: string) {
    if (!validColor(color)) return 0;
    const [r, g, b] = [1, 3, 5].map(i => {
      const v = parseInt(color.slice(i, i + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function qrContrast(a: string, b: string) {
  if (!validColor(a) || !validColor(b)) return 0;
  const x = qrLuminance(a), y = qrLuminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function qrSvg(matrix: QrMatrix, quiet: number, size: number, foreground: string, background: string) {
  if (!validColor(foreground) || !validColor(background) || !Number.isInteger(size) || size < 128 || size > 2048) throw Error("Invalid export settings.");
  const geometry = qrGeometry(matrix, quiet);
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 ' + geometry.size + ' ' + geometry.size +
    '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="' + background + '"/><path fill="' + foreground + '" d="' + geometry.path + '"/></svg>';
}

type NativeDetector = { detect: (source: ImageBitmap | HTMLCanvasElement) => Promise<{ rawValue: string }[]> };
type DetectorConstructor = new (options: { formats: string[] }) => NativeDetector;
export async function decodeQr(canvas: HTMLCanvasElement): Promise<{ text: string; multiple: boolean } | null> {
  const Detector = (globalThis as typeof globalThis & { BarcodeDetector?: DetectorConstructor }).BarcodeDetector;
  if (Detector) {
    try {
      const found = await new Detector({ formats: ["qr_code"] }).detect(canvas);
      if (found.length) return { text: found[0].rawValue, multiple: found.length > 1 };
    } catch { /* Fall back to the local decoder. */ }
  }
  const { default: decode } = await import("jsqr");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw Error("Image processing is unavailable.");
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const found = decode(image.data, image.width, image.height);
  return found ? { text: found.data, multiple: false } : null;
}
export function drawQr(canvas: HTMLCanvasElement, matrix: QrMatrix, quiet: number, size: number, foreground: string, background: string) {
  qrSvg(matrix, quiet, size, foreground, background);
  const total = matrix.length + 2 * quiet, ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Image export is unavailable.");
  canvas.width = canvas.height = size; ctx.fillStyle = background; ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = foreground;
  matrix.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) {
      const l = Math.round((x + quiet) * size / total), t = Math.round((y + quiet) * size / total);
      const r = Math.round((x + quiet + 1) * size / total), b = Math.round((y + quiet + 1) * size / total);
      ctx.fillRect(l, t, r - l, b - t);
    }
  }));
}
