"use client";

import { useEffect, useState } from "react";
import catalog from "@/lib/batch3/font-catalog.json";
import { batchSettings, withBatchSettings } from "@/lib/preferences";
import { usePreferences } from "../preferences";
import { Panel } from "../workbench";

const categories=["Sans Serif","Serif","Display","Handwriting","Monospace"];
type Font = typeof catalog[number];

function FontPreview({font,text,size,spacing,ink,paper,bold,italic}:{
  font:Font;text:string;size:number;spacing:number;ink:string;paper:string;bold:boolean;italic:boolean;
}) {
  const atkinson=font.id==="atkinsonhyperlegible";
  const variable=font.weight.includes(" ");
  const asset=atkinson&&(italic||bold)?"/batch-3-fonts/atkinsonhyperlegible-"+(italic?"italic":"bold")+".ttf":font.font;
  const alias="Batch3-"+font.id+(atkinson&&italic?"-italic":atkinson&&bold?"-bold":"");
  const [result,setResult]=useState<{asset:string;ok:boolean}>();
  useEffect(()=>{
    let stopped=false;
    const face=new FontFace(alias,"url("+asset+")",{weight:variable?font.weight:"400"});
    void face.load().then(loaded=>{
      if(!stopped){document.fonts.add(loaded);setResult({asset,ok:true});}
    }).catch(()=>{if(!stopped)setResult({asset,ok:false});});
    return ()=>{stopped=true;document.fonts.delete(face);};
  },[alias,asset,font.weight,variable]);
  const active=result?.asset===asset;
  const [min,max]=font.weight.split(" ").map(Number);
  const weight=variable?Math.min(max,Math.max(min,bold?700:400)):400;
  return <section className="min-w-0 rounded-lg border p-3">
    <h3 className="font-semibold">{font.name}</h3>
    <p className="mb-2 text-sm text-muted-foreground">{font.category} · {variable?"Weights "+font.weight:"Regular preview"}{atkinson?" · Bold and italic available":""}</p>
    <div className="min-h-20 whitespace-pre-wrap break-words rounded border p-3" style={{fontFamily:'"'+alias+'", sans-serif',fontWeight:weight,fontSynthesis:"none",fontSize:size,letterSpacing:spacing,color:ink,backgroundColor:paper}}>
      {active?(result?.ok?text:"Preview unavailable."):"Loading preview…"}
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
  const [selected,setSelected]=useState(["atkinsonhyperlegible"]);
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
      <p role="status">{matches.length} families · {selected.length} of 4 selected</p>
      <ul className="grid max-h-56 gap-2 overflow-auto rounded border p-2 sm:grid-cols-2 lg:grid-cols-3">
        {matches.map(font=><li key={font.id}><label className="flex items-center gap-2">
          <input type="checkbox" checked={selected.includes(font.id)} disabled={!selected.includes(font.id)&&selected.length>=4}
            onChange={event=>setSelected(previous=>event.target.checked?[...previous,font.id]:previous.filter(id=>id!==font.id))}/>
          {font.name}
        </label></li>)}
      </ul>
      <label className="grid gap-1">Preview text<textarea rows={2} maxLength={1000} value={text} onChange={event=>setText(event.target.value)}/></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Size ({fontSize}px) <input type="range" min={12} max={72} value={fontSize} onChange={event=>setSize(Number(event.target.value))}
          onBlur={()=>{if(size!==undefined)void prefs.save({action:"settings",change:state=>withBatchSettings(state,{fontSize:size})});}}/></label>
        <label>Letter spacing ({spacing}px) <input type="range" min={0} max={8} value={spacing} onChange={event=>setSpacing(Number(event.target.value))}/></label>
        <label>Text color <input type="color" value={ink} onChange={event=>setInk(event.target.value)}/></label>
        <label>Background <input type="color" value={paper} onChange={event=>setPaper(event.target.value)}/></label>
        <label><input type="checkbox" checked={bold} onChange={event=>setBold(event.target.checked)}/> Bold where available</label>
        <label><input type="checkbox" checked={italic} onChange={event=>setItalic(event.target.checked)}/> Atkinson italic</label>
      </div>
    </Panel>
    <Panel><h2 className="text-lg font-semibold">Compare fonts</h2>
      {!selected.length&&<p>Select up to four families to preview.</p>}
      <div className="grid gap-3 sm:grid-cols-2">{selected.map(id=><FontPreview key={id} font={catalog.find(font=>font.id===id)!}
        text={text} size={fontSize} spacing={spacing} ink={ink} paper={paper} bold={bold} italic={italic}/>)}</div>
    </Panel>
  </>;
}
