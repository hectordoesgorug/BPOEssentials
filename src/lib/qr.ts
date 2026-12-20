export const qrTypes = ["Text","URL","Wi-Fi","Email","Telephone","SMS","vCard","Event","Bitcoin"] as const;
export type QrType = typeof qrTypes[number];
export type QrLevel = "L" | "M" | "Q" | "H";
export const contactFields = [
  ["firstName","First name"],["lastName","Last name"],["organization","Organization"],["position","Position (Work)"],
  ["workPhone","Phone (Work)"],["homePhone","Phone (Private)"],["mobilePhone","Phone (Mobile)"],
  ["workFax","Fax (Work)"],["homeFax","Fax (Private)"],["contactEmail","Email"],["website","Website"],
  ["street","Street"],["zip","ZIP code"],["city","City"],["state","State"],["country","Country"],
] as const;
type ContactField = typeof contactFields[number][0];
export type QrFields = Record<ContactField,string> & { text: string; url: string; ssid: string; password: string; security: string; hidden: boolean; email: string; subject: string; body: string; telephone: string;
  smsPhone:string; smsMessage:string; eventName:string; eventLocation:string; eventStart:string; eventEnd:string; bitcoinAddress:string; bitcoinAmount:string };
export const emptyQrFields: QrFields = { text: "", url: "", ssid: "", password: "", security: "WPA", hidden: false, email: "", subject: "", body: "", telephone: "",
  firstName:"",lastName:"",organization:"",position:"",workPhone:"",homePhone:"",mobilePhone:"",workFax:"",homeFax:"",
  contactEmail:"",website:"",street:"",zip:"",city:"",state:"",country:"",smsPhone:"",smsMessage:"",
  eventName:"",eventLocation:"",eventStart:"",eventEnd:"",bitcoinAddress:"",bitcoinAmount:"" };
export function safeWebUrl(value: string) {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
function phoneNumber(value:string) {
  const phone=value.trim();
  if (!/^\+?[\d ()-]{3,30}$/.test(phone) || !/\d/.test(phone)) throw Error("Enter a valid telephone number.");
  return phone.replace(/[ ()-]/g,"");
}
function emailAddress(value:string) {
  const address=value.trim();
  if (!/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(address)) throw Error("Enter a valid email address.");
  return address;
}
function validateText(value:string) {
  if (Array.from(value).some(char => {
    const code = char.charCodeAt(0);
    return (code < 32 && code !== 10 && code !== 13) || code === 127;
  })) throw Error("Control characters are not supported.");
}
function escapeContent(value:string) {
  validateText(value);
  return value.replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/;/g,"\\;").replace(/,/g,"\\,");
}
function foldLines(lines:string[]) {
  const encoder=new TextEncoder();
  return lines.map(line=>{
    let result="",length=0;
    for (const char of line) {
      const bytes=encoder.encode(char).length;
      if(length+bytes>75){result+="\r\n ";length=1;}
      result+=char;length+=bytes;
    }
    return result;
  }).join("\r\n")+"\r\n";
}
export function localCalendarTime(value:string) {
  const match=/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)(?::(\d\d))?$/.exec(value);
  if(!match) throw Error("Enter a valid local date and time.");
  const [,y,m,d,h,min,s="00"]=match;
  const date=new Date(value);
  if(!Number.isFinite(date.getTime()) || date.getFullYear()!==Number(y) || date.getMonth()+1!==Number(m) ||
    date.getDate()!==Number(d) || date.getHours()!==Number(h) || date.getMinutes()!==Number(min) || date.getSeconds()!==Number(s))
    throw Error("This local date or time does not exist.");
  return date;
}
function calendarStamp(date:Date){return date.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");}
export type EventIdentity={uid:string;stamp:string};
export function qrPayload(type: QrType, f: QrFields, event?:EventIdentity) {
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
  if(type==="Telephone")return "tel:"+phoneNumber(f.telephone);
  if(type==="SMS"){
    validateText(f.smsMessage);
    return "sms:"+phoneNumber(f.smsPhone)+(f.smsMessage?"?body="+encodeURIComponent(f.smsMessage):"");
  }
  if(type==="vCard"){
    if(!f.firstName.trim()&&!f.lastName.trim())throw Error("Enter a first or last name.");
    const e=(value:string)=>escapeContent(value.trim());
    const lines=["BEGIN:VCARD","VERSION:3.0","N:"+e(f.lastName)+";"+e(f.firstName)+";;;",
      "FN:"+e([f.firstName.trim(),f.lastName.trim()].filter(Boolean).join(" "))];
    if(f.organization.trim())lines.push("ORG:"+e(f.organization));
    if(f.position.trim())lines.push("TITLE:"+e(f.position));
    for(const [key,kind] of [["workPhone","WORK,VOICE"],["homePhone","HOME,VOICE"],["mobilePhone","CELL,VOICE"],["workFax","WORK,FAX"],["homeFax","HOME,FAX"]] as const)
      if(f[key].trim())lines.push("TEL;TYPE="+kind+":"+phoneNumber(f[key]));
    if(f.contactEmail.trim())lines.push("EMAIL:"+e(emailAddress(f.contactEmail)));
    if(f.website.trim()){const url=safeWebUrl(f.website.trim());if(!url)throw Error("Enter a valid HTTP or HTTPS website.");lines.push("URL:"+e(url));}
    if([f.street,f.city,f.state,f.zip,f.country].some(v=>v.trim()))
      lines.push("ADR:;;"+[f.street,f.city,f.state,f.zip,f.country].map(e).join(";"));
    return foldLines([...lines,"END:VCARD"]);
  }
  if(type==="Event"){
    if(!f.eventName.trim()||!event)throw Error("Enter an event name and valid start and end times.");
    const start=localCalendarTime(f.eventStart),end=localCalendarTime(f.eventEnd);
    if(end<=start)throw Error("End must be later than start.");
    const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//BPO Essentials//QR Event//EN","BEGIN:VEVENT",
      "UID:"+escapeContent(event.uid),"DTSTAMP:"+event.stamp,"DTSTART:"+calendarStamp(start),"DTEND:"+calendarStamp(end),
      "SUMMARY:"+escapeContent(f.eventName.trim())];
    if(f.eventLocation.trim())lines.push("LOCATION:"+escapeContent(f.eventLocation.trim()));
    return foldLines([...lines,"END:VEVENT","END:VCALENDAR"]);
  }
  if(type==="Bitcoin"){
    const address=f.bitcoinAddress;
    const legacy=/^[13][1-9A-HJ-NP-Za-km-z]{25,34}$/.test(address);
    const lower=address.toLowerCase(),bech=/^bc1[qp][ac-hj-np-z02-9]{9,86}$/.test(lower) &&
      (address===lower||address===address.toUpperCase());
    if(!legacy&&!bech)throw Error("Enter a supported Bitcoin mainnet address. Only syntax is checked.");
    const amount=f.bitcoinAmount;
    if(amount&&!/^\d{1,16}(?:\.\d{1,8})?$/.test(amount))throw Error("Enter a decimal BTC amount with at most eight decimal places.");
    return "bitcoin:"+address+(amount?"?amount="+amount:"");
  }
  throw Error("Unsupported QR content type.");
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
