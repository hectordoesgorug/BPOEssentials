"use client";

import { useEffect, useRef, useState } from "react";
import catalog from "@/lib/batch3/font-catalog.json";
import { batchSettings, withBatchSettings } from "@/lib/preferences";
import { usePreferences } from "../preferences";
import { Panel } from "../workbench";

const categories=["Sans Serif","Serif","Display","Handwriting","Monospace"];
type Font = typeof catalog[number];

const faces=new Map<string,Promise<FontFace>>();
const waiting:Array<()=>void>=[];
let loading=0;
function loadFace(alias:string,asset:string,weight:string,signal:AbortSignal):Promise<FontFace>{
  return new Promise((resolve,reject)=>{
    const start=()=>{
      if(signal.aborted){reject(signal.reason);return;}
      const existing=faces.get(alias);
      if(existing){existing.then(resolve,reject);return;}
      let face:FontFace;
      try{face=new FontFace(alias,"url("+asset+")",{weight});}
      catch(error){reject(error);return;}
      loading++;
      const promise=face.load().then(loaded=>{document.fonts.add(loaded);return loaded;});
      faces.set(alias,promise);
      void promise.then(resolve,error=>{faces.delete(alias);reject(error);}).finally(()=>{
        loading--;while(loading<4&&waiting.length)waiting.shift()!();
      });
    };
    if(loading<4)start();else waiting.push(start);
  });
}

function FontPreview({font,text,size,spacing,ink,paper,bold,italic}:{
  font:Font;text:string;size:number;spacing:number;ink:string;paper:string;bold:boolean;italic:boolean;
}) {
  const atkinson=font.id==="atkinsonhyperlegible";
  const variable=font.weight.includes(" ");
  const asset=atkinson&&(italic||bold)?"/batch-3-fonts/atkinsonhyperlegible-"+(italic?"italic":"bold")+".ttf":font.font;
  const alias="Batch3-"+font.id+(atkinson&&italic?"-italic":atkinson&&bold?"-bold":"");
  const [result,setResult]=useState<{asset:string;ok:boolean}>();
  const card=useRef<HTMLElement>(null);
  useEffect(()=>{
    const controller=new AbortController();
    const begin=()=>{
      if(typeof FontFace==="undefined"){setResult({asset,ok:false});return;}
      void loadFace(alias,asset,variable?font.weight:"400",controller.signal).then(()=>{
        if(!controller.signal.aborted)setResult({asset,ok:true});
      }).catch(()=>{if(!controller.signal.aborted)setResult({asset,ok:false});});
    };
    const observer=typeof IntersectionObserver==="undefined"?undefined:new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){observer?.disconnect();begin();}
    },{rootMargin:"250px"});
    if(observer&&card.current)observer.observe(card.current);else setResult({asset,ok:false});
    return ()=>{controller.abort();observer?.disconnect();};
  },[alias,asset,font.weight,variable]);
  const active=result?.asset===asset;
  const [min,max]=font.weight.split(" ").map(Number);
  const weight=variable?Math.min(max,Math.max(min,bold?700:400)):400;
  return <section ref={card} className="min-w-0 rounded-lg border p-3">
    <h3 className="font-semibold">{font.name}</h3>
    <p className="mb-2 text-sm text-muted-foreground">{font.category} · {variable?"Weights "+font.weight:"Regular preview"}{atkinson?" · Bold and italic available":""}</p>
    <div className="min-h-20 whitespace-pre-wrap break-words rounded border p-3" style={{fontFamily:'"'+alias+'", sans-serif',fontWeight:weight,fontSynthesis:"none",fontSize:size,letterSpacing:spacing,color:ink,backgroundColor:paper}}>
      {active?(result?.ok?text:"Preview unavailable."):"Preview loads near the viewport."}
    </div>
    <div className="mt-3 flex flex-wrap gap-4 text-sm">
      <a className="underline" href={font.license}>SIL OFL 1.1</a>
      <a className="underline" href={font.source} target="_blank" rel="noreferrer">Official source and fonts</a>
    </div>
  </section>;
}

export function FontBrowser(){
  const prefs=usePreferences();
  const [query,setQuery]=useState(""),[category,setCategory]=useState("");
  const [text,setText]=useState("The quick brown fox jumps over the lazy dog.");
  const [size,setSize]=useState<number>(),[spacing,setSpacing]=useState(0),[ink,setInk]=useState("#183141"),[paper,setPaper]=useState("#ffffff");
  const [bold,setBold]=useState(false),[italic,setItalic]=useState(false);
  const fontSize=size??batchSettings(prefs.state).fontSize;
  const matches=catalog.filter(font=>(!category||font.category===category)&&font.name.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <Panel>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Search fonts <input value={query} onChange={event=>setQuery(event.target.value)}/></label>
        <label>Category <select value={category} onChange={event=>setCategory(event.target.value)}>
          <option value="">All categories</option>{categories.map(value=><option key={value}>{value}</option>)}</select></label>
      </div>
      <p role="status">{matches.length} families</p>
      <label className="grid gap-1">Preview text<textarea rows={2} maxLength={1000} value={text} onChange={event=>setText(event.target.value)}/></label>
      <div className="@container"><div className="grid gap-3 @[36rem]:grid-cols-2">
        <div className="grid gap-3 @[36rem]:grid-cols-2">
        <label>Size ({fontSize}px) <input type="range" min={12} max={72} value={fontSize} onChange={event=>setSize(Number(event.target.value))}
          onBlur={()=>{if(size!==undefined)void prefs.save({action:"settings",change:state=>withBatchSettings(state,{fontSize:size})});}}/></label>
        <label>Letter spacing ({spacing}px) <input type="range" min={0} max={8} value={spacing} onChange={event=>setSpacing(Number(event.target.value))}/></label>
        </div><div className="grid gap-3 @[36rem]:grid-cols-2">
        <label>Text color <input type="color" value={ink} onChange={event=>setInk(event.target.value)}/></label>
        <label>Background <input type="color" value={paper} onChange={event=>setPaper(event.target.value)}/></label>
        </div>
        <label><input type="checkbox" checked={bold} onChange={event=>setBold(event.target.checked)}/> Bold where available</label>
        <label><input type="checkbox" checked={italic} onChange={event=>setItalic(event.target.checked)}/> Atkinson italic</label>
      </div></div>
    </Panel>
    <Panel><h2 className="text-lg font-semibold">Font catalog</h2>
      {!matches.length&&<p>No matching families.</p>}
      <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{matches.map(font=><FontPreview key={font.id} font={font}
        text={text} size={fontSize} spacing={spacing} ink={ink} paper={paper} bold={bold} italic={italic}/>)}</div>
    </Panel>
  </>;
}
