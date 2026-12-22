"use client";
import { ClearButton } from "@/components/clear-button";


import { useEffect, useRef, useState } from "react";
import { Image as ImageIcon } from "lucide-react";
import { EmptyState } from "../empty-state";
import { TextWorkspace } from "../text-workspace";
import { Panel } from "../workbench";
import { Segmented } from "../segmented";
import { Picker } from "../batch3/shared";
import { useToolReset } from "../batch4/use-tool-reset";
import { decode, dispose, encode, mobilePixels } from "@/lib/batch3/images";
import { downloadFile, portableName } from "@/lib/batch3/files";
import { initialCaption, overlayLayout, renderCaption, type Caption, type Overlay } from "@/lib/batch2/caption";

export default function AddCaption() {
  const [config, setConfig] = useState<Caption>(initialCaption);
  const [file, setFile] = useState<File>(), [bitmap, setBitmap] = useState<ImageBitmap>();
  const [format, setFormat] = useState<"JPG" | "PNG">("JPG");
  const [overlays, setOverlays] = useState<Overlay[]>([]), [selected, setSelected] = useState<number>();
  const next = useRef(0);
  const drag = useRef<{ id: number; x: number; y: number; cx: number; cy: number } | undefined>(undefined);
  const active = overlays.find(o => o.id === selected);
  const [error, setError] = useState(""), [ready, setReady] = useState(false), [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null), revision = useRef(0);
  function update(patch: Partial<Caption>) { revision.current++; setConfig(c => ({ ...c, ...patch })); }
  function updateOverlay(id: number, patch: Partial<Overlay>) {
    revision.current++; setOverlays(old => old.map(o => o.id === id ? { ...o, ...patch } : o));
  }
  function clearCaptions() {
    revision.current++; setConfig(initialCaption); setOverlays([]); setSelected(undefined); setFormat("JPG"); setError("");
  }
  useToolReset("add-caption", () => {
    clearCaptions(); setFile(undefined); setBitmap(undefined); setReady(false);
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
      rendered = renderCaption(bitmap, config, false, overlays);
      target.width = rendered.width; target.height = rendered.height;
      const ctx = target.getContext("2d");
      if (!ctx) throw Error("Canvas is unavailable.");
      ctx.drawImage(rendered, 0, 0); setReady(true); setError("");
    } catch (e) { setReady(false); setError(e instanceof Error ? e.message : "Preview failed."); }
    finally { if (rendered) dispose(rendered); }
    });
    return () => cancelAnimationFrame(frame);
  }, [bitmap, config, overlays]);
  async function save() {
    if (!bitmap || busy || !ready) return;
    const id = ++revision.current;
    setBusy(true); setError("");
    let rendered: ReturnType<typeof renderCaption> | undefined;
    try {
      rendered = renderCaption(bitmap, config, format === "JPG", overlays);
      const { blob } = await encode(rendered, format === "JPG" ? "image/jpeg" : "image/png", .92);
      if (id !== revision.current) return;
      downloadFile({ name: portableName((file?.name.replace(/\.[^.]+$/, "") || "image") + "-caption." + format.toLowerCase()), file: blob });
    } catch (e) { if (id === revision.current) setError(e instanceof Error ? e.message : "Export failed."); }
    finally { if (rendered) dispose(rendered); setBusy(false); }
  }
  function textField(label: string, key: "top" | "bottom" | "text") {
    return <label>{label}<textarea rows={3} maxLength={1000} value={config[key]} onChange={e => update({ [key]: e.target.value })}/></label>;
  }
  function customUpdate(patch: Partial<Overlay>) {
    if (active) updateOverlay(active.id, patch);
    else update(patch);
  }
  function deselect() {
    setSelected(undefined);
    update({ text: "" });
  }
  function addOverlay() {
    if (!config.text.trim()) return;
    const id = ++next.current;
    setOverlays(old => [...old, { id, text: config.text, font: config.font, size: config.size, color: config.color,
      uppercase: config.uppercase, outline: config.outline, x: .5, y: Math.max(.1, .5 - old.length * .08) }]);
    setSelected(id); revision.current++;
  }
  let boxes: ReturnType<typeof overlayLayout> = [];
  if (bitmap && config.mode === "Custom") {
    try { boxes = overlayLayout(bitmap.width, bitmap.height, overlays); } catch { /* Preview reports invalid layout. */ }
  }
  const typography = config.mode === "Custom" && active ? active : config;
  return <TextWorkspace id="add-caption">
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Panel>
        <Picker label="Image" accept="image/jpeg,image/png,image/webp" accepted={!!bitmap} action="Replace Image" onFiles={files => {
          revision.current++; setBitmap(undefined); setError(""); setFile(files[0]); setReady(false);
        }}/>
        {bitmap && <>
        <Segmented label="Style" options={["Meme", "Caption Bar", "Text", "Custom"]} value={config.mode} onChange={mode => { setSelected(undefined); update({ mode }); }}/>
        {config.mode === "Meme" ? <div className="grid gap-3 sm:grid-cols-2">{textField("Top text", "top")}{textField("Bottom text", "bottom")}</div> :
          config.mode === "Custom" ? <>
            <label>Caption<textarea rows={3} maxLength={1000} value={active?.text ?? config.text} onChange={e => customUpdate({ text: e.target.value })}/></label>
            <div className="actions"><button disabled={!!active || !config.text.trim()} onClick={addOverlay}>Add</button>
              <button disabled={!active} onClick={() => { setOverlays(old => old.filter(o => o.id !== selected)); setSelected(undefined); revision.current++; }}>Remove</button>
              {active && <button onClick={deselect}>Deselect</button>}</div>
          </> : <>{textField(config.mode === "Text" ? "Text" : "Caption", "text")}</>}
        {config.mode === "Caption Bar" && <>
          <Segmented label="Position" options={["Above", "Below"]} value={config.below ? "Below" : "Above"} onChange={v => update({ below: v === "Below" })}/>
        </>}
        {config.mode === "Text" && <fieldset><legend>Text position</legend><div className="grid w-fit grid-cols-3 gap-1">
          {["Top left", "Top center", "Top right", "Middle left", "Center", "Middle right", "Bottom left", "Bottom center", "Bottom right"].map((v, i) =>
            <button key={v} aria-label={v} aria-pressed={config.position === i} onClick={() => update({ position: i })}>{i + 1}</button>)}
        </div></fieldset>}
        <label className="flex items-center gap-2"><input type="checkbox" checked={typography.uppercase} onChange={e => customUpdate({ uppercase: e.target.checked })}/>Uppercase</label>
        <div className={"grid items-end gap-3 " + (config.mode === "Caption Bar" ? "sm:grid-cols-2 xl:grid-cols-4" : "sm:grid-cols-3")}>
        <label>Typeface<select value={typography.font} onChange={e => customUpdate({ font: e.target.value })}>
          {["sans-serif", "serif", "monospace", "system-ui"].map(v => <option key={v}>{v}</option>)}</select></label>
        <label>Font size ({typography.size}% of width)<input type="range" min="1" max="15" value={typography.size} onChange={e => customUpdate({ size: Number(e.target.value) })}/></label>
        {config.mode === "Caption Bar" && <label>Bar background color<input type="color" value={config.background} onChange={e => update({ background: e.target.value })}/></label>}
        <label>Text color<input type="color" value={typography.color} onChange={e => customUpdate({ color: e.target.value })}/></label>
        </div>
        {config.mode !== "Caption Bar" && <label className="flex items-center gap-2"><input type="checkbox" checked={typography.outline} onChange={e => customUpdate({ outline: e.target.checked })}/>Outline</label>}
        <Segmented label="Export format" options={["JPG", "PNG"]} value={format} onChange={v => { revision.current++; setFormat(v); }}/>
        <div className="flex flex-wrap justify-end gap-2"><button className="primary" disabled={!ready || busy} onClick={() => void save()}>Download {format}</button>
          <ClearButton description={"Clear captions and caption settings. Keep the image."} onClick={clearCaptions}>Clear</ClearButton></div>
        {error && <p role="alert" className="text-error">{error}</p>}
        </>}
        {!bitmap && error && <p role="alert" className="text-error">{error}</p>}
      </Panel>
      <Panel><h2>Image preview</h2>{bitmap ? <div className="relative">
        <canvas ref={canvas} aria-label="Caption preview" className="block h-auto w-full" onPointerDown={deselect}/>
        {config.mode === "Custom" && boxes.map(box => <button key={box.id} aria-label={"Caption " + box.text} aria-pressed={selected === box.id}
          className={"absolute min-h-0 min-w-0 touch-none rounded-none border bg-transparent p-0 " + (selected === box.id ? "border-accent" : "border-transparent hover:border-control")}
          style={{ left: box.left / bitmap.width * 100 + "%", top: box.top / bitmap.height * 100 + "%",
            width: box.width / bitmap.width * 100 + "%", height: box.height / bitmap.height * 100 + "%" }}
          onPointerDown={e => {
            e.currentTarget.setPointerCapture(e.pointerId); setSelected(box.id);
            drag.current = { id: box.id, x: e.clientX, y: e.clientY, cx: box.x / bitmap.width, cy: box.y / bitmap.height };
          }}
          onPointerMove={e => {
            const d = drag.current, rect = canvas.current?.getBoundingClientRect();
            if (!d || d.id !== box.id || !rect) return;
            updateOverlay(d.id, { x: d.cx + (e.clientX - d.x) / rect.width, y: d.cy + (e.clientY - d.y) / rect.height });
          }}
          onPointerUp={() => { drag.current = undefined; }} onPointerCancel={() => { drag.current = undefined; }}
          onKeyDown={e => {
            if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
            e.preventDefault(); setSelected(box.id);
            const step = e.shiftKey ? .05 : .01;
            updateOverlay(box.id, { x: box.x / bitmap.width + (e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0),
              y: box.y / bitmap.height + (e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0) });
          }}/>)}
      </div> :
        <EmptyState icon={ImageIcon} title="No image loaded">Select images to preview them here.</EmptyState>}</Panel>
    </div>
  </TextWorkspace>;
}
