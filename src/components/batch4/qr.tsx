"use client";
import { useEffect, useRef, useState } from "react";
import { Segmented } from "@/components/segmented";
import { button, primary, field, Panel, Check, Select, CopyButton, message } from "./shared";
import { emptyQrFields, qrPayload, encodeQr, qrGeometry, qrSvg, qrContrast, qrLuminance, drawQr, decodeQr, safeWebUrl, type QrFields, type QrType, type QrLevel, type QrMatrix } from "@/lib/qr";
import { downloadFile } from "@/lib/batch3/files";
import { MediaDeviceSelect, useMediaSession } from "./media-session";

type ScanResult = { text: string; multiple: boolean };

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
  let payload = "", validation = "";
  try { payload = qrPayload(type, fields); } catch (error) { validation = message(error); }
  const key = JSON.stringify([payload, level]);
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
        const canvas = document.createElement("canvas");
        drawQr(canvas, matrix, Number(quiet), Number(size), foreground, background);
        canvas.toBlob(blob => {
          if (blob) downloadFile({ name: "qr-code.png", file: blob });
          else setStatus("PNG export failed.");
        }, "image/png");
      }
    } catch (error) { setStatus(message(error)); }
  }
  return <>
    <Panel title="QR content">
      <Segmented label="Content type" value={type} options={["Text", "URL", "Wi-Fi", "Email", "Telephone"]} onChange={v => { setType(v); setStatus(""); }} />
      {type === "Text" && input("text", "Plain text", true)}
      {type === "URL" && input("url", "Website URL")}
      {type === "Wi-Fi" && <>
        {input("ssid", "Network name")}{input("password", "Network password")}
        <Select label="Security" value={fields.security} options={["WPA", "WEP", "nopass"]} onChange={v => change("security", v)} />
        <Check label="Hidden network" checked={fields.hidden} onChange={v => change("hidden", v)} />
      </>}
      {type === "Email" && <>{input("email", "Email address")}{input("subject", "Subject (optional)")}{input("body", "Message (optional)", true)}</>}
      {type === "Telephone" && input("telephone", "Telephone number")}
    </Panel>
    <Panel title="Appearance">
      <Segmented label="Error correction" value={level} options={["L", "M", "Q", "H"]} onChange={setLevel} />
      <div className="grid gap-3 sm:grid-cols-2">
        {([["Foreground color", foreground, setForeground], ["Background color", background, setBackground]] as const).map(([label, value, setter]) =>
          <label key={label} className="grid gap-1">{label}<input type="color" className="h-10 w-full rounded border" value={value} onChange={e => setter(e.target.value)} /></label>)}
        <label className="grid gap-1">Output size (pixels)<input className={field} type="number" min="128" max="2048" value={size} onChange={e => setSize(e.target.value)} /></label>
        <label className="grid gap-1">Quiet zone (modules)<input className={field} type="number" min="4" max="12" value={quiet} onChange={e => setQuiet(e.target.value)} /></label>
      </div>
      {(qrContrast(foreground, background) < 3 || qrLuminance(foreground) >= qrLuminance(background)) && <p role="status" className="text-error">Low contrast or light foreground may make scanning unreliable.</p>}
      {(!validSize || !validQuiet) && <p role="alert">Use 128–2048 pixels and 4–12 quiet-zone modules.</p>}
      {geometry && <svg role="img" aria-label="QR preview" viewBox={`0 0 ${geometry.size} ${geometry.size}`} className="w-full max-w-xs" shapeRendering="crispEdges">
        <rect width="100%" height="100%" fill={background} /><path fill={foreground} d={geometry.path} />
      </svg>}
      <p role="status">{payload ? encoded?.key === key ? encoded.error || "" : "Preparing preview…" : validation}</p>
      <div className="flex flex-wrap gap-2"><CopyButton label="Copy content" value={matrix ? payload : ""} />
        <button className={button} disabled={!matrix || !validSize || !validQuiet} onClick={() => exportCode("png")}>Download PNG</button>
        <button className={button} disabled={!matrix || !validSize || !validQuiet} onClick={() => exportCode("svg")}>Download SVG</button>
      </div><p role="status">{status}</p>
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
  const request = useRef(0);
  useEffect(() => () => { request.current++; }, []);
  async function scan(file?: Blob) {
    if (!file) return;
    const id = ++request.current; setResult(null); setStatus("Scanning…");
    try {
      const found = await scanFile(file);
      if (id === request.current) { setResult(found); setStatus(found ? "Code found." : "No QR code found. Try a clearer image."); }
    } catch (error) { if (id === request.current) setStatus(message(error)); }
  }
  async function paste() {
    const id = ++request.current;
    try {
      if (!navigator.clipboard?.read) throw Error("Clipboard image access is unavailable.");
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.find(t => ["image/png", "image/jpeg", "image/webp"].includes(t));
        if (type) { const blob = await item.getType(type); if (id === request.current) await scan(blob); return; }
      }
      if (id === request.current) setStatus("The clipboard contains no supported image.");
    } catch { if (id === request.current) setStatus("Clipboard image access was denied or unavailable."); }
  }
  return <>
    <Panel title="Scan an image">
      <p>A scan may return only one code from an image.</p>
      <div className="rounded-lg border border-dashed p-4" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void scan(e.dataTransfer.files[0]); }}>
        <label className="grid gap-2">Upload or drop a QR image<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { void scan(e.target.files?.[0]); e.target.value = ""; }} /></label>
      </div>
      <div className="flex flex-wrap gap-2"><button className={button} onClick={() => void paste()}>Paste image</button>
        <button className={button} onClick={() => { request.current++; setResult(null); setStatus("Scan cancelled or cleared."); }}>Cancel or clear</button></div>
      <p role="status">{status}</p>
    </Panel>
    <Panel title="Live camera">
      <p>Open a dedicated tab to scan with your camera.</p>
      <a className={primary + " justify-self-start"} href="/media/qr" target="_blank" rel="noopener noreferrer">Open live scanner in new tab</a>
    </Panel>
    {result && <QrResult result={result} />}
  </>;
}

export function QrTool() {
  const [mode, setMode] = useState("Generate");
  return <><div className="mb-4"><Segmented label="Mode" value={mode} options={["Generate", "Scan"]} onChange={setMode} /></div>
    {mode === "Generate" ? <GenerateQr /> : <ScanQr />}</>;
}

export function LiveQrScanner() {
  const session = useMediaSession("video");
  const video = useRef<HTMLVideoElement>(null);
  const [result, setResult] = useState<ScanResult | null>(null), [status, setStatus] = useState("");
  const { stream, stop, setStatus: setSessionStatus } = session;
  useEffect(() => {
    const element = video.current;
    if (!element || !stream) return;
    element.srcObject = stream;
    let live = true, timer: ReturnType<typeof setTimeout>;
    const canvas = document.createElement("canvas");
    async function frame() {
      if (!live || !element) return;
      try {
        if (element.videoWidth && element.videoHeight) {
          const scale = Math.min(1, 1024 / Math.max(element.videoWidth, element.videoHeight));
          canvas.width = Math.max(1, Math.round(element.videoWidth * scale)); canvas.height = Math.max(1, Math.round(element.videoHeight * scale));
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (!ctx) throw Error("Camera processing is unavailable.");
          ctx.drawImage(element, 0, 0, canvas.width, canvas.height);
          const found = await decodeQr(canvas);
          if (!live) return;
          if (found) { setResult(found); setStatus("Code found. Capture stopped."); stop(); setSessionStatus("Capture stopped."); return; }
        }
      } catch (error) { if (live) { setStatus(message(error)); stop(); setSessionStatus("Capture stopped."); } return; }
      if (live) timer = setTimeout(() => void frame(), 500);
    }
    timer = setTimeout(() => void frame(), 500);
    return () => { live = false; clearTimeout(timer); element.srcObject = null; };
  }, [stream, stop, setSessionStatus]);
  return <>
    <h1 className="mb-4">Live QR Scanner</h1>
    <Panel title="Camera">
      <MediaDeviceSelect session={session} kind="Camera" />
      <div className="flex flex-wrap gap-2">
        <button className={primary} disabled={!!stream || session.pending} onClick={() => { setResult(null); setStatus(""); void session.start(); }}>Start</button>
        <button className={button} disabled={!stream && !session.pending} onClick={() => { stop(); session.setStatus("Capture stopped."); }}>Stop</button>
      </div>
      <p role="status">{session.status}</p>
      <video ref={video} autoPlay muted playsInline aria-label="Live scanning preview" className="w-full rounded-lg bg-background" />
      <p role="status">{status}</p>
    </Panel>
    {result && <QrResult result={result} />}
  </>;
}
