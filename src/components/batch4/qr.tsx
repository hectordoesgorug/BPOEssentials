"use client";
import { useEffect, useRef, useState } from "react";
import { Type, Link, Wifi, Mail, Phone, MessageSquare, Contact, CalendarDays, Bitcoin } from "lucide-react";
import { Segmented } from "@/components/segmented";
import { button, field, Panel, Check, Select, CopyButton, message } from "./shared";
import { contactFields, qrTypes, emptyQrFields, qrPayload, encodeQr, qrGeometry, qrSvg, qrContrast, qrLuminance, drawQr, decodeQr, safeWebUrl, type EventIdentity, type QrFields, type QrType, type QrLevel, type QrMatrix } from "@/lib/qr";
import { downloadFile } from "@/lib/batch3/files";
import { Picker } from "../batch3/shared";

type ScanResult = { text: string; multiple: boolean };
const typeIcons=[Type,Link,Wifi,Mail,Phone,MessageSquare,Contact,CalendarDays,Bitcoin];

function QrResult({ result }: { result: ScanResult }) {
  const url = safeWebUrl(result.text);
  return <Panel title="Decoded content">
    {result.multiple && <p role="status">Multiple codes were detected. Showing the first result.</p>}
    <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all rounded-lg border p-3">{result.text}</pre>
    <div className="flex flex-wrap gap-2"><CopyButton value={result.text} label="Copy content" />
      {url && <a className={button} href={url} target="_blank" rel="noopener noreferrer">Open HTTP/HTTPS link</a>}
    </div>
  </Panel>;
}

function GenerateQr() {
  const [type, setType] = useState<QrType>("Text"), [fields, setFields] = useState(emptyQrFields);
  const [level, setLevel] = useState<QrLevel>("M"), [foreground, setForeground] = useState("#000000"), [background, setBackground] = useState("#ffffff");
  const [size, setSize] = useState("512"), [quiet, setQuiet] = useState("4");
  const [encoded, setEncoded] = useState<{ key: string; matrix?: QrMatrix; error?: string }>();
  const [status, setStatus] = useState("");
  const [event,setEvent]=useState<EventIdentity>();
  const exportGeneration=useRef(0);
  let payload = "", validation = "";
  try { payload = qrPayload(type, fields,event); } catch (error) { validation = message(error); }
  const key = JSON.stringify([payload, level]);
  useEffect(()=>{
    const generation=exportGeneration;
    generation.current++;
    return()=>{generation.current++;};
  },[key]);
  useEffect(() => {
    if (!payload) return;
    let live = true;
    void encodeQr(payload, level).then(matrix => { if (live) setEncoded({ key, matrix }); })
      .catch(error => { if (live) setEncoded({ key, error: message(error) }); });
    return () => { live = false; };
  }, [payload, level, key]);
  const matrix = encoded?.key === key ? encoded.matrix : undefined;
  const validSize = Number.isInteger(Number(size)) && Number(size) >= 128 && Number(size) <= 2048;
  const validQuiet = Number.isInteger(Number(quiet)) && Number(quiet) >= 4 && Number(quiet) <= 12;
  const geometry = matrix && validQuiet ? qrGeometry(matrix, Number(quiet)) : null;
  function change<K extends keyof QrFields>(name: K, value: QrFields[K]) { setFields(f => ({ ...f, [name]: value })); setStatus(""); }
  function input(name: keyof Omit<QrFields, "hidden">, label: string, multiline = false) {
    return <label className="grid gap-1">{label}{multiline
      ? <textarea className={field} value={fields[name]} onChange={e => change(name, e.target.value)} />
      : <input className={field} value={fields[name]} autoComplete="off" onChange={e => change(name, e.target.value)} />}</label>;
  }
  function exportCode(format: "png" | "svg") {
    if (!matrix || !validSize || !validQuiet) return;
    try {
      if (format === "svg") {
        downloadFile({ name: "qr-code.svg", file: new Blob([qrSvg(matrix, Number(quiet), Number(size), foreground, background)], { type: "image/svg+xml" }) });
      } else {
        const generation=exportGeneration.current;
        const canvas = document.createElement("canvas");
        drawQr(canvas, matrix, Number(quiet), Number(size), foreground, background);
        canvas.toBlob(blob => {
          if(generation!==exportGeneration.current)return;
          if (blob) downloadFile({ name: "qr-code.png", file: blob });
          else setStatus("PNG export failed.");
        }, "image/png");
      }
    } catch (error) { setStatus(message(error)); }
  }
  return <>
    <Panel title="QR content">
      <div role="group" aria-label="Content type" className="@container"><div className="grid grid-cols-2 gap-2 @[22rem]:grid-cols-3">
        {qrTypes.map((value,i)=>{const Icon=typeIcons[i];return <button type="button" key={value} aria-pressed={type===value}
          className={"text-action border "+(type===value?"border-accent bg-selected text-accent":"border-control bg-surface hover:bg-hover")} onClick={()=>{
            if(value==="Event"&&!event)setEvent({uid:crypto.randomUUID()+"@bpo-essentials",stamp:new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z")});
            setType(value);setStatus("");
          }}><Icon size={18} aria-hidden/> {value}</button>;})}
      </div></div>
      {type === "Text" && input("text", "Plain text", true)}
      {type === "URL" && input("url", "Website URL")}
      {type === "Wi-Fi" && <>
        {input("ssid", "Network name")}{input("password", "Network password")}
        <Select label="Security" value={fields.security} options={["WPA", "WEP", "nopass"]} onChange={v => change("security", v)} />
        <Check label="Hidden network" checked={fields.hidden} onChange={v => change("hidden", v)} />
      </>}
      {type === "Email" && <>{input("email", "Email address")}{input("subject", "Subject (optional)")}{input("body", "Message (optional)", true)}</>}
      {type === "Telephone" && input("telephone", "Telephone number")}
      {type==="SMS"&&<>{input("smsPhone","Phone number")}{input("smsMessage","Message (optional)",true)}</>}
      {type==="vCard"&&<div className="@container"><div className="grid gap-3 @[32rem]:grid-cols-2 @[48rem]:grid-cols-3">
        {contactFields.map(([name,label])=><div key={name}>{input(name,label)}</div>)}
      </div></div>}
      {type==="Event"&&<>{input("eventName","Event name")}{input("eventLocation","Location (optional)")}
        <p className="text-sm text-muted-foreground">Dates and times use this device’s local time zone.</p>
        {(["eventStart","eventEnd"] as const).map(name=><label key={name}>{name==="eventStart"?"Start date and time":"End date and time"}
          <input type="datetime-local" value={fields[name]} onChange={e=>change(name,e.target.value)}/></label>)}</>}
      {type==="Bitcoin"&&<>{input("bitcoinAddress","Bitcoin address")}{input("bitcoinAmount","Amount (BTC, optional)")}
        <p className="text-sm text-muted-foreground">Address syntax is checked. Checksum, ownership and recipient identity are unverified.</p></>}
    </Panel>
    <Panel title="Appearance">
      <div className="grid min-w-0 gap-6 md:grid-cols-2">
      <div className="grid content-start gap-3">
      <Segmented label="Error correction" value={level} options={["L", "M", "Q", "H"]} onChange={setLevel} />
        {([["Foreground color", foreground, setForeground], ["Background color", background, setBackground]] as const).map(([label, value, setter]) =>
          <label key={label} className="grid gap-1">{label}<input type="color" className="h-10 w-full rounded border" value={value} onChange={e => setter(e.target.value)} /></label>)}
        <label className="grid gap-1">Output size (pixels)<input className={field} type="number" min="128" max="2048" value={size} onChange={e => setSize(e.target.value)} /></label>
        <label className="grid gap-1">Quiet zone (modules)<input className={field} type="number" min="4" max="12" value={quiet} onChange={e => setQuiet(e.target.value)} /></label>
      {(qrContrast(foreground, background) < 3 || qrLuminance(foreground) >= qrLuminance(background)) && <p role="status" className="text-error">Low contrast or light foreground may make scanning unreliable.</p>}
      {(!validSize || !validQuiet) && <p role="alert">Use 128–2048 pixels and 4–12 quiet-zone modules.</p>}
      </div>
      <div className="grid min-w-0 content-start justify-items-center gap-4">
      {geometry && <svg role="img" aria-label="QR preview" viewBox={`0 0 ${geometry.size} ${geometry.size}`} className="w-full max-w-sm" shapeRendering="crispEdges">
        <rect width="100%" height="100%" fill={background} /><path fill={foreground} d={geometry.path} />
      </svg>}
      <p role="status">{payload ? encoded?.key === key ? encoded.error || "" : "Preparing preview…" : validation}</p>
      <div className="flex flex-wrap justify-center gap-2"><CopyButton label="Copy content" value={matrix ? payload : ""} />
        <button className={button} disabled={!matrix || !validSize || !validQuiet} onClick={() => exportCode("png")}>Download PNG</button>
        <button className={button} disabled={!matrix || !validSize || !validQuiet} onClick={() => exportCode("svg")}>Download SVG</button>
      </div><p role="status">{status}</p>
      </div>
      </div>
    </Panel>
  </>;
}

async function scanFile(file: Blob) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 12 * 1024 ** 2) throw Error("Choose a PNG, JPEG or WebP image up to 12 MiB.");
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 16_000_000) throw Error("Image exceeds the 16 megapixel limit.");
    const scale = Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d"); if (!context) throw Error("Image processing is unavailable.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await decodeQr(canvas);
  } finally { bitmap.close(); }
}

function ScanQr() {
  const [result, setResult] = useState<ScanResult | null>(null), [status, setStatus] = useState("");
  const [filename,setFilename]=useState("");
  const request = useRef(0);
  useEffect(() => () => { request.current++; }, []);
  async function scan(file?: Blob) {
    if (!file) return;
    const id = ++request.current; setStatus("Scanning…");
    try {
      const found = await scanFile(file);
      if (id === request.current) { setFilename(file instanceof File?file.name:"QR image");setResult(found); setStatus(found ? "Code found." : "No QR code found. Try a clearer image."); }
    } catch (error) { if (id === request.current) setStatus(message(error)); }
  }
  return <>
    <Panel title="Scan an image">
      <p>A scan may return only one code from an image.</p>
      <Picker label="QR image" accepted={!!filename} action="Replace image" accept="image/png,image/jpeg,image/webp" onFiles={files=>void scan(files[0])}/>
      {filename&&<p className="break-all">{filename}</p>}
      <div className="flex flex-wrap gap-2">
        <button className={button} onClick={() => { request.current++; setResult(null);setFilename(""); setStatus("Scan cancelled or cleared."); }}>Cancel or clear</button></div>
      <p role="status">{status}</p>
    </Panel>
    {result && <QrResult result={result} />}
  </>;
}

export function QrTool() {
  const [mode, setMode] = useState("Generate");
  return <><div className="mb-4"><Segmented label="Mode" value={mode} options={["Generate", "Scan"]} onChange={setMode} /></div>
    {mode === "Generate" ? <GenerateQr /> : <ScanQr />}</>;
}
