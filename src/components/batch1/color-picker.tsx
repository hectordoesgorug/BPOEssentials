"use client";
import { useState, useSyncExternalStore } from "react";
import { Pipette, Lock, Unlock } from "lucide-react";
import { TextWorkspace } from "@/components/text-workspace";
import { Panel, Copy } from "@/components/workbench";
import { IconCopy, ModeRibbon } from "./polish-controls";
import { useToolReset } from "@/components/batch4/use-tool-reset";
import { type Color, fromHex, hex, representations, hue, harmonies, harmony, scale, steps, cssName, randomColor, ink } from "@/lib/batch1/color";
const initial:Color={h:225,s:100,l:74,a:1};
type Eye={open:()=>Promise<{sRGBHex:string}>};
const eyeConstructor=()=>(globalThis as typeof globalThis & {EyeDropper?:new()=>Eye}).EyeDropper;
const subscribe=()=>()=>{};
export default function ColorPicker(){
  const [color,setColor]=useState(initial),[entry,setEntry]=useState(hex(initial)),[mode,setMode]=useState("Convert");
  const [relation,setRelation]=useState("Complementary"),[prefix,setPrefix]=useState("brand");
  const [palette,setPalette]=useState<Color[]>(()=>Array.from({length:5},(_,i)=>({...initial,h:hue(initial.h+i*70),s:65,l:55})));
  const [locks,setLocks]=useState<boolean[]>(Array(5).fill(false)),[status,setStatus]=useState("");
  function select(c:Color){setColor(c);setEntry(hex(c,c.a<1));setStatus("");}
  useToolReset("color-picker",()=>{select(initial);setMode("Convert");setRelation("Complementary");setPrefix("brand");setLocks(Array(5).fill(false));setPalette(Array.from({length:5},randomColor));});
  const EyeDropper=useSyncExternalStore(subscribe,eyeConstructor,()=>undefined);
  const related=harmony(color,relation), shades=scale(color);
  const css=(colors:Color[],name:string,numbered=false)=>colors.map((c,i)=>"  --"+name+"-"+(numbered?i+1:steps[i])+": "+hex(c,c.a<1)+";").join("\n");
  const swatch=(c:Color,i:number)=><div key={i} className="grid min-w-0 gap-1">
    <div className="h-24 rounded border border-control" style={{backgroundColor:hex(c,c.a<1)}}/>
    <div className="flex flex-wrap items-center justify-between gap-1"><Copy value={hex(c,c.a<1)} label={hex(c,c.a<1)}/><button onClick={()=>select(c)}>Use</button></div>
  </div>;
  return <TextWorkspace id="color-picker"><div className="mb-4"><ModeRibbon label="Color modes" options={["Convert","Harmonies","Scale","Palette generator"]} value={mode} onChange={setMode}/></div>
    {mode==="Convert"&&<Panel>
      <div className="grid gap-4 md:grid-cols-2"><div className="grid gap-3">
        <div className="h-36 rounded border border-control" style={{backgroundColor:hex(color,color.a<1)}}/>
        <div className="flex items-center gap-2"><input type="color" aria-label="Select color" value={hex(color)} onChange={e=>select({...fromHex(e.target.value)!,a:color.a})}/>
          <input aria-label="Hex color" value={entry} onChange={e=>{setEntry(e.target.value);const c=fromHex(e.target.value);if(c)setColor(c);}}/>
          <button aria-label="Sample screen color" disabled={!EyeDropper} onClick={async()=>{try{if(EyeDropper){const r=await new EyeDropper().open();const c=fromHex(r.sRGBHex);if(c)select(c);}}catch{setStatus("Color sampling cancelled or unavailable.");}}}><Pipette size={18}/></button></div>
        {!fromHex(entry)&&<p role="alert">Enter a valid hexadecimal color.</p>}
        {!EyeDropper&&<small>Screen color sampling is unavailable in this browser.</small>}
        {(["h","s","l","a"] as const).map((k,i)=><label key={k}>{["Hue","Saturation","Lightness","Alpha"][i]} · {Math.round(color[k]*(k==="a"?100:1))}{k==="h"?"°":"%"}
          <input type="range" min="0" max={k==="h"?360:k==="a"?1:100} step={k==="a"?.01:1} value={color[k]} onChange={e=>select({...color,[k]:Number(e.target.value)})}/></label>)}
      </div><div className="grid content-start gap-2">{Object.entries(representations(color)).map(([k,v])=><div key={k} className="flex items-center justify-between gap-2 border-b border-control py-2"><span>{k}</span><code className="break-all">{v}</code><Copy value={v}/></div>)}</div></div>
      {["Tints","Shades"].map((name,j)=><div key={name}><h3>{name}</h3><div className="grid grid-cols-5 gap-2">{[1,2,3,4,5].map(i=>{const c={...color,l:color.l+((j?0:100)-color.l)*i/6};return <button key={i} title={hex(c)} aria-label={"Copy "+hex(c)} style={{backgroundColor:hex(c),color:ink(c)}} onClick={()=>void navigator.clipboard.writeText(hex(c)).then(()=>setStatus("Copied"),()=>setStatus("Copy blocked."))}>{hex(c)}</button>;})}</div></div>)}
    </Panel>}
    {mode==="Harmonies"&&<Panel><div className="actions">{Object.keys(harmonies).map(r=><button key={r} aria-pressed={r===relation} onClick={()=>setRelation(r)}>{r}</button>)}
      <Copy value={css(related,"color",true)} label="Copy CSS"/></div><div className="grid gap-3 sm:grid-cols-2">{related.map(swatch)}</div></Panel>}
    {mode==="Scale"&&<Panel><label>Color name<input value={prefix} maxLength={40} onChange={e=>setPrefix(e.target.value)}/></label>
      {!cssName(prefix)&&<p role="alert">Use a letter followed by letters, numbers, hyphens or underscores.</p>}
      {cssName(prefix)&&<div className="actions"><Copy label="Copy CSS variables" value={css(shades,prefix)}/>
        <Copy label="Copy Tailwind" value={"@theme {\n"+css(shades,prefix).replaceAll("--"+prefix,"--color-"+prefix)+"\n}"}/></div>}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{shades.map((c,i)=><div key={i} className="batch1-scale-item grid min-w-0 gap-1 text-center">
        <button type="button" className="batch1-scale-swatch" style={{backgroundColor:hex(c)}}
          aria-label={"Copy scale step "+steps[i]+" "+hex(c)} onClick={async()=>{try{await navigator.clipboard.writeText(hex(c));setStatus("Copied "+hex(c));}catch{setStatus("Copy blocked.");}}}/>
        <span className="batch1-scale-tooltip" aria-hidden>{hex(c)}</span>
        <span>{steps[i]}</span></div>)}</div></Panel>}
    {mode==="Palette generator"&&<Panel><div className="actions"><button onClick={()=>setPalette(p=>p.map((c,i)=>locks[i]?c:randomColor()))}>Generate</button><Copy label="Copy CSS" value={css(palette,"color",true)}/></div>
      <div className="batch1-palette">{palette.map((c,i)=><div key={i} className="grid min-h-40 content-end justify-items-center gap-2 p-2" style={{backgroundColor:hex(c),color:ink(c)}}>
        <button aria-label={(locks[i]?"Unlock":"Lock")+" color "+(i+1)} aria-pressed={locks[i]} onClick={()=>setLocks(l=>l.map((v,j)=>j===i?!v:v))}>{locks[i]?<Lock size={18}/>:<Unlock size={18}/>}</button>
        <div className="flex items-center justify-center gap-1"><span className="text-xs">{hex(c)}</span><IconCopy value={hex(c)} label={"Copy color "+(i+1)} onError={setStatus}/></div></div>)}</div></Panel>}
    <p className="min-h-5 text-sm text-muted-foreground" role="status">{status}</p>
  </TextWorkspace>;
}
