"use client";
import { useEffect, useMemo, useState } from "react";
import { TextWorkspace } from "./text-workspace";
import { Panel, Copy } from "./workbench";
import { Segmented } from "./segmented";
import { useToolReset } from "./batch4/use-tool-reset";
import { careerValidation, emptyCareer, sectionNames, careerBlocks, plainCareer, layoutCareer, pdfFonts, exportCareerPdf, exportCareerDocx, type CareerDraft, type Measure } from "@/lib/career-documents";

const templates=[["Classic","Modern","Contemporary"],["Standard Professional","Modern Professional","Minimalist"]] as const;
const fields=[
  ["recipient","Recipient details"],["company","Company name"],["position","Target position"],["date","Date"],
  ["salutation","Salutation"],["opening","Opening paragraph"],["experience","Relevant experience and qualifications"],
  ["motivation","Motivation for applying"],["closing","Closing paragraph"],["signoff","Complimentary close"]
] as const;
const fallback:Measure=(text,size)=>Array.from(text).length*size*.58;

export default function CareerBuilder({letter=false}:{letter?:boolean}) {
  const id=letter?"cover-letter-builder":"resume-builder";
  const [draft,setDraft]=useState(()=>emptyCareer(letter));
  const [measure,setMeasure]=useState<Measure>(()=>fallback);
  const [fontReady,setFontReady]=useState(false);
  const [status,setStatus]=useState(""),[busy,setBusy]=useState(false);
  useToolReset(id,()=>{setDraft(emptyCareer(letter));setStatus("");});
  useEffect(()=>{
    let active=true;
    void pdfFonts().then(({regular,bold})=>{
      if(active){setMeasure(()=>((text,size,strong)=>{
        try{return (strong?bold:regular).widthOfTextAtSize(text,size);}
        catch {return Array.from(text).length*size*.65;}
      }) as Measure);setFontReady(true);}
    }).catch(()=>{});
    return ()=>{active=false;};
  },[]);
  const pages=useMemo(()=>layoutCareer(draft,letter,measure),[draft,letter,measure]);
  const validation=careerValidation(draft,letter);
  const text=plainCareer(draft,letter);
  function change<K extends keyof CareerDraft>(key:K,value:CareerDraft[K]){
    setDraft(d=>({...d,[key]:value}));setStatus("");
  }
  function entries(section:string,update:(items:CareerDraft["sections"][string])=>CareerDraft["sections"][string]){
    setDraft(d=>({...d,sections:{...d.sections,[section]:update(d.sections[section])}}));setStatus("");
  }
  async function download(format:"pdf"|"docx"){
    if(validation||busy)return;
    setBusy(true);setStatus("");
    try{
      const blob=await (format==="pdf"?exportCareerPdf(draft,letter):exportCareerDocx(draft,letter));
      const url=URL.createObjectURL(blob);
      const a=document.createElement("a");a.href=url;a.download=(letter?"cover-letter":"resume")+"."+format;a.click();
      window.setTimeout(()=>URL.revokeObjectURL(url),30000);
      setStatus("Download prepared.");
    }catch(e){setStatus(e instanceof Error?e.message:"Export failed. Try again.");}
    finally{setBusy(false);}
  }
  const field=(key:"name"|"contact"|"summary"|typeof fields[number][0],label:string,multiline=false)=><label key={key}>{label}
    {multiline?<textarea value={draft[key]} maxLength={4000} onChange={e=>change(key,e.target.value)}/>:
    <input value={draft[key]} maxLength={400} onChange={e=>change(key,e.target.value)}/>}</label>;
  return <TextWorkspace id={id}>
    <div className="grid min-w-0 items-start gap-5 @[1280px]:grid-cols-2">
      <div className="min-w-0">
        <Panel><h2>{letter?"Letter details":"Personal and contact information"}</h2>
          {field("name","Name")}{field("contact","Contact information",true)}
          {letter?fields.map(([key,label])=>field(key,label,["opening","experience","motivation","closing"].includes(key))):field("summary","Professional summary",true)}
          {letter && <details><summary className="cursor-pointer">Writing prompts</summary>
            <p>Open with the role and your interest. Describe a relevant example in your own words. Explain why the organization appeals to you, then close with a clear next step.</p></details>}
        </Panel>
        {!letter && sectionNames.map(section=><Panel key={section}><h2>{section}</h2>
          {draft.sections[section].map((entry,index)=><div className="panel grid gap-2 p-3" key={entry.id}>
            <label>{section==="Custom sections"?"Section title":"Entry title"}<input maxLength={400} value={entry.text} onChange={e=>entries(section,items=>items.map(v=>v.id===entry.id?{...v,text:e.target.value}:v))}/></label>
            <label>Details<textarea maxLength={4000} value={entry.detail} onChange={e=>entries(section,items=>items.map(v=>v.id===entry.id?{...v,detail:e.target.value}:v))}/></label>
            <div className="actions">
              {[-1,1].map(delta=><button key={delta} disabled={index+delta<0||index+delta>=draft.sections[section].length} onClick={()=>entries(section,items=>{const next=[...items];[next[index],next[index+delta]]=[next[index+delta],next[index]];return next;})}>{delta<0?"Move up":"Move down"}</button>)}
              <button onClick={()=>entries(section,items=>items.filter(v=>v.id!==entry.id))}>Remove</button>
            </div>
          </div>)}
          <button disabled={draft.sections[section].length>=12} onClick={()=>entries(section,items=>[...items,{id:Math.max(0,...items.map(v=>v.id))+1,text:"",detail:""}])}>Add entry</button>
        </Panel>)}
      </div>
      <div className="min-w-0">
        <Panel><h2>Document settings</h2>
          <Segmented label="Template" options={templates[Number(letter)]} value={draft.template} onChange={v=>change("template",v)}/>
          {draft.template==="Contemporary" && <p>Two columns may be less suitable for automated résumé parsing.</p>}
          <Segmented label="Paper" options={["A4","US Letter"]} value={draft.paper} onChange={v=>change("paper",v)}/>
          {!letter && <label>Font size (pt)<input type="range" min="9" max="14" value={draft.size} onChange={e=>change("size",Number(e.target.value))}/><span>{draft.size} pt</span></label>}
          {draft.template!=="Classic" && draft.template!=="Minimalist" && <label>Accent color<input type="color" value={draft.accent} onChange={e=>change("accent",e.target.value)}/></label>}
          <p className="text-sm text-muted-foreground">PDF uses a standard font with limited character coverage. Use DOCX if your text contains unsupported characters. Preview is approximate for unsupported characters, and DOCX pagination can vary by editor. Documents are limited to 30,000 characters and 12 entries per section.</p>
          <div className="actions">
            <button disabled={!!validation||busy||!fontReady} onClick={()=>void download("pdf")}>Export PDF</button>
            <button disabled={!!validation||busy} onClick={()=>void download("docx")}>Export DOCX</button>
            {letter && <Copy value={text} label="Copy plain text"/>}
          </div>
          {validation && <p>{validation}</p>}<p role="status">{status}</p>
        </Panel>
        <Panel><h2>Live preview</h2>
          {!careerBlocks(draft,letter).length && <p>Enter details to preview your document.</p>}
          {pages.map((page,i)=><svg key={i} role="img" aria-label={"Document preview, page "+(i+1)} viewBox={`0 0 ${page.width} ${page.height}`} className="w-full border border-control bg-white">
            {page.lines.map((line,j)=><text key={j} x={line.x} y={line.y} fontFamily="Helvetica, Arial, sans-serif" fontSize={line.size} fontWeight={line.bold?700:400} fill={line.accent?draft.accent:"#222831"}>{line.text}</text>)}
          </svg>)}
        </Panel>
      </div>
    </div>
  </TextWorkspace>;
}
