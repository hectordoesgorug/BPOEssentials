"use client";

import { useEffect, useRef, useState } from "react";
import { TextWorkspace } from "../text-workspace";
import { Panel } from "../workbench";
import { Segmented } from "../segmented";
import { Picker } from "../batch3/shared";
import { useToolReset } from "../batch4/use-tool-reset";
import { decode, dispose, encode, mobilePixels } from "@/lib/batch3/images";
import { downloadFile, portableName } from "@/lib/batch3/files";
import { initialCaption, renderCaption, type Caption } from "@/lib/batch2/caption";

export default function AddCaption() {
  const [config, setConfig] = useState<Caption>(initialCaption);
  const [file, setFile] = useState<File>(), [bitmap, setBitmap] = useState<ImageBitmap>();
  const [format, setFormat] = useState<"JPG" | "PNG">("JPG");
  const [error, setError] = useState(""), [ready, setReady] = useState(false), [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null), revision = useRef(0);
  function update(patch: Partial<Caption>) { revision.current++; setConfig(c => ({ ...c, ...patch })); }
  useToolReset("add-caption", () => {
    revision.current++; setFile(undefined); setBitmap(undefined); setConfig(initialCaption); setFormat("JPG"); setError(""); setReady(false);
  });
  useEffect(() => {
    let cancelled = false, opened: ImageBitmap | undefined;
    if (file) void decode(file, mobilePixels).then(({ bitmap: image }) => {
      if (cancelled) { image.close(); return; }
      opened = image; setBitmap(image);
    }).catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : "Could not read image."); });
    return () => { cancelled = true; opened?.close(); };
  }, [file]);
  useEffect(() => {
    if (!bitmap || !canvas.current) return;
    const target = canvas.current;
    const frame = requestAnimationFrame(() => {
    let rendered: ReturnType<typeof renderCaption> | undefined;
    try {
      rendered = renderCaption(bitmap, config);
      target.width = rendered.width; target.height = rendered.height;
      const ctx = target.getContext("2d");
      if (!ctx) throw Error("Canvas is unavailable.");
      ctx.drawImage(rendered, 0, 0); setReady(true); setError("");
    } catch (e) { setReady(false); setError(e instanceof Error ? e.message : "Preview failed."); }
    finally { if (rendered) dispose(rendered); }
    });
    return () => cancelAnimationFrame(frame);
  }, [bitmap, config]);
  async function save() {
    if (!bitmap || busy || !ready) return;
    const id = ++revision.current;
    setBusy(true); setError("");
    let rendered: ReturnType<typeof renderCaption> | undefined;
    try {
      rendered = renderCaption(bitmap, config, format === "JPG");
      const { blob } = await encode(rendered, format === "JPG" ? "image/jpeg" : "image/png", .92);
      if (id !== revision.current) return;
      downloadFile({ name: portableName((file?.name.replace(/\.[^.]+$/, "") || "image") + "-caption." + format.toLowerCase()), file: blob });
    } catch (e) { if (id === revision.current) setError(e instanceof Error ? e.message : "Export failed."); }
    finally { if (rendered) dispose(rendered); setBusy(false); }
  }
  function textField(label: string, key: "top" | "bottom" | "text") {
    return <label>{label}<textarea rows={3} maxLength={1000} value={config[key]} onChange={e => update({ [key]: e.target.value })}/></label>;
  }
  return <TextWorkspace id="add-caption">
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Panel>
        <Picker label="Image" accept="image/jpeg,image/png,image/webp" accepted={!!file} onFiles={files => {
          revision.current++; setBitmap(undefined); setError(""); setFile(files[0]); setReady(false);
        }}/>
        <Segmented label="Style" options={["Meme", "Caption Bar", "Text"]} value={config.mode} onChange={mode => update({ mode })}/>
        {config.mode === "Meme" ? <>{textField("Top text", "top")}{textField("Bottom text", "bottom")}</> :
          <>{textField(config.mode === "Text" ? "Text" : "Caption", "text")}</>}
        {config.mode === "Caption Bar" && <>
          <Segmented label="Position" options={["Above", "Below"]} value={config.below ? "Below" : "Above"} onChange={v => update({ below: v === "Below" })}/>
          <label>Bar background color<input type="color" value={config.background} onChange={e => update({ background: e.target.value })}/></label>
        </>}
        {config.mode === "Text" && <fieldset><legend>Text position</legend><div className="grid w-fit grid-cols-3 gap-1">
          {["Top left", "Top center", "Top right", "Middle left", "Center", "Middle right", "Bottom left", "Bottom center", "Bottom right"].map((v, i) =>
            <button key={v} aria-label={v} aria-pressed={config.position === i} onClick={() => update({ position: i })}>{i + 1}</button>)}
        </div></fieldset>}
        <label className="flex items-center gap-2"><input type="checkbox" checked={config.uppercase} onChange={e => update({ uppercase: e.target.checked })}/>Uppercase</label>
        <label>Typeface<select value={config.font} onChange={e => update({ font: e.target.value })}>
          {["sans-serif", "serif", "monospace", "system-ui"].map(v => <option key={v}>{v}</option>)}</select></label>
        <label>Font size ({config.size}% of width)<input type="range" min="1" max="15" value={config.size} onChange={e => update({ size: Number(e.target.value) })}/></label>
        <label>Text color<input type="color" value={config.color} onChange={e => update({ color: e.target.value })}/></label>
        {config.mode !== "Caption Bar" && <label className="flex items-center gap-2"><input type="checkbox" checked={config.outline} onChange={e => update({ outline: e.target.checked })}/>Outline</label>}
        <Segmented label="Export format" options={["JPG", "PNG"]} value={format} onChange={v => { revision.current++; setFormat(v); }}/>
        <button className="primary" disabled={!ready || busy} onClick={() => void save()}>Download {format}</button>
        {error && <p role="alert" className="text-error">{error}</p>}
      </Panel>
      <Panel><h2>Live preview</h2>{bitmap ? <canvas ref={canvas} aria-label="Caption preview" className="max-h-[75vh] w-full object-contain"/> :
        <p className="text-muted-foreground">Choose an image to preview your caption.</p>}</Panel>
    </div>
  </TextWorkspace>;
}
