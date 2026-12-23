"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Award, BriefcaseBusiness, ChevronRight, FileDown, FileText, GraduationCap, Languages, LayoutList, ListChecks, Mail, Palette, Pencil, Plus, RotateCcw, SlidersHorizontal, Trash2, Trophy, UserRound, Wrench, ZoomIn, ZoomOut, Scan, type LucideIcon } from "lucide-react";
import { TextWorkspace } from "./text-workspace";
import { Copy } from "./workbench";
import { useToolReset } from "./batch4/use-tool-reset";
import { SegmentedTabs } from "./segmented";
import {
  careerValidation, emptyCareer, resumeSections, letterGroups, templates, margins, spacings,
  careerBlocks, plainCareer, layoutCareer, pdfFonts, exportCareerPdf, exportCareerDocx, resetCareerDesign, readableAccent,
  type CareerDraft, type Measure, type Sheet
} from "@/lib/career-documents";
import styles from "./career-builder.module.css";

const fallback:Measure=(text,size)=>Array.from(text).length*size*.58;
const sectionIcons:Record<string,LucideIcon>={
  "Personal details":UserRound,"Professional summary":FileText,"Work experience":BriefcaseBusiness,
  Education:GraduationCap,Skills:ListChecks,"Certifications and training":Award,Languages,
  "Projects and portfolio":Wrench,"Awards and achievements":Trophy,"Custom sections":LayoutList,
  Sender:UserRound,"Recipient & date":Mail,"Letter content":FileText,"Greeting & sign-off":Pencil
};
const letterFields:Record<string,readonly (readonly [keyof CareerDraft,string,boolean?])[]>={
  Sender:[["name","Name"],["contact","Contact information",true]],
  "Recipient & date":[["recipient","Recipient details"],["company","Company name"],["position","Target position"],["date","Date"]],
  "Letter content":[["opening","Opening paragraph",true],["experience","Relevant experience and qualifications",true],
    ["motivation","Motivation for applying",true],["closing","Closing paragraph",true]],
  "Greeting & sign-off":[["salutation","Salutation"],["signoff","Complimentary close"]]
};
const prompts=["Introduce the role and your interest.","Describe a relevant example and its outcome.",
  "Explain what draws you to the organization.","Thank the reader and suggest a next step."];
const designGroups=["Template","Typography","Color","Page","Layout"] as const;
const designIcons=[LayoutList,SlidersHorizontal,Palette,FileText,ListChecks];
const presets=[["BPO blue","#245a81"],["Teal","#086e65"],["Violet","#66459b"],["Forest","#246447"],["Slate","#485968"]] as const;
type DesignGroup=typeof designGroups[number];

function SheetDrawing({sheet,accent,selected,onSelect}:{sheet:Sheet;accent:string;selected?:string;onSelect?:(section:string)=>void}){
  const regions:{section:string;x:number;y:number;width:number;height:number}[]=[];
  for(const line of sheet.lines){
    const last=regions[regions.length-1];
    if(last&&last.section===line.section&&last.x===line.x){
      last.height=line.top+line.height-last.y;
    }else regions.push({section:line.section,x:line.x,y:line.top,width:line.width,height:line.height});
  }
  return <svg viewBox={`0 0 ${sheet.width} ${sheet.height}`} className={styles.sheetSvg}
    role={onSelect?"group":"img"} aria-label="Document sheet">
    {sheet.lines.map((line,i)=><text key={i} x={line.x} y={line.y} fontFamily="Helvetica, Arial, sans-serif"
      fontSize={line.size} fontWeight={line.bold?700:400} fill={line.accent?accent:"#222831"}>{line.text}</text>)}
    {sheet.rules.map((r,i)=><line key={i} x1={r.x} y1={r.y} x2={r.x+r.width} y2={r.y} stroke={accent}/>)}
    {onSelect&&regions.map((r,i)=><rect key={i} x={r.x-3} y={r.y} width={r.width+6} height={r.height}
      className={styles.region} data-selected={selected===r.section} data-section={r.section} role="button" tabIndex={0}
      aria-label={`Edit ${r.section}`} onClick={()=>onSelect(r.section)}
      onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onSelect(r.section);}}}/>)}
  </svg>;
}
function MiniTemplate({template,letter,measure}:{template:string;letter:boolean;measure:Measure}){
  const sample={...emptyCareer(letter),template,name:"Alex Rivera",contact:"alex@example.test",
    summary:"Customer support professional with experience coordinating service requests.",
    salutation:"Dear hiring team,",opening:"I am interested in the support role.",
    experience:"I have supported customers and documented solutions.",closing:"Thank you for your consideration.",signoff:"Alex Rivera"};
  sample.sections["Work experience"]=[
    {id:1,text:"Support specialist",detail:"Resolved customer requests, documented outcomes and coordinated follow-up with the team. Maintained clear case notes and shared recurring issues with colleagues."},
    {id:2,text:"Service associate",detail:"Guided customers through account questions, tracked open requests and prepared handoff notes for the next shift."},
    {id:3,text:"Team coordinator",detail:"Organized daily assignments, reviewed service records and helped colleagues find reference material."}
  ];
  sample.sections.Education=[{id:1,text:"Service operations",detail:"Professional training"}];
  sample.sections.Skills=[{id:1,text:"Communication, case management and reporting",detail:""}];
  sample.sections.Languages=[{id:1,text:"English and Filipino",detail:""}];
  const sheet=layoutCareer(sample,letter,measure)[0];
  return <div className={styles.miniSheet} aria-hidden><SheetDrawing sheet={sheet} accent={sample.accent}/></div>;
}
export default function CareerBuilder({letter=false}:{letter?:boolean}) {
  const id=letter?"cover-letter-builder":"resume-builder";
  const [draft,setDraft]=useState(()=>emptyCareer(letter));
  const [measure,setMeasure]=useState<Measure>(()=>fallback);
  const [fontReady,setFontReady]=useState(false);
  const [status,setStatus]=useState(""),[busy,setBusy]=useState(false);
  const [mode,setMode]=useState<"Write"|"Design">("Write");
  const [pane,setPane]=useState<"Edit"|"Preview">("Edit");
  const [section,setSection]=useState(""),[entry,setEntry]=useState<number|null>(null);
  const [design,setDesign]=useState<DesignGroup|"">("");
  const [candidate,setCandidate]=useState("");
  const [zoom,setZoom]=useState<number|null>(null);
  const [fit,setFit]=useState(60);
  const preview=useRef<HTMLDivElement>(null);
  const pages=useMemo(()=>layoutCareer(draft,letter,measure),[draft,letter,measure]);
  const validation=careerValidation(draft,letter);
  const text=plainCareer(draft,letter);
  const words=[draft.opening,draft.experience,draft.motivation,draft.closing].join(" ").trim().split(/\s+/).filter(Boolean).length;
  const hasContent=careerBlocks(draft,letter).length>0;
  const currentZoom=zoom??fit;
  const scale=currentZoom/100*96/72;
  useToolReset(id,()=>{
    setDraft(emptyCareer(letter));setStatus("");setMode("Write");setPane("Edit");setSection("");setEntry(null);
    setDesign("");setCandidate("");setZoom(null);
  });
  useEffect(()=>{
    let active=true;
    void pdfFonts().then(({regular,bold})=>{
      if(active){setMeasure(()=>((t,s,b)=>{try{return (b?bold:regular).widthOfTextAtSize(t,s);}
        catch{return Array.from(t).length*s*.65;}}) as Measure);setFontReady(true);}
    }).catch(()=>{});
    return ()=>{active=false;};
  },[]);
  useEffect(()=>{
    const node=preview.current;if(!node)return;
    const update=()=>{
      if(!node.clientWidth||!node.clientHeight)return;
      const page=pages[0];
      setFit(Math.max(10,Math.floor(Math.min((node.clientWidth-32)/(page.width*96/72),
        (node.clientHeight-76)/(page.height*96/72),1)*100)));
    };
    const observer=new ResizeObserver(update);observer.observe(node);update();
    return ()=>observer.disconnect();
  },[pages,pane]);
  function change<K extends keyof CareerDraft>(key:K,value:CareerDraft[K]){
    setDraft(d=>({...d,[key]:value}));setStatus("");
  }
  function entries(name:string,update:(items:CareerDraft["sections"][string])=>CareerDraft["sections"][string]){
    setDraft(d=>({...d,sections:{...d.sections,[name]:update(d.sections[name])}}));setStatus("");
  }
  function selectSection(name:string,focus=true){
    setMode("Write");setSection(name);setEntry(null);setPane("Edit");
    if(focus)requestAnimationFrame(()=>{
      document.getElementById(id+"-editor")?.scrollTo({top:0});focusHeading();
      const canvas=document.getElementById(id+"-canvas");
      const region=Array.from(canvas?.querySelectorAll<SVGRectElement>("[data-section]")??[]).find(r=>r.dataset.section===name);
      if(canvas&&region&&canvas.clientHeight){
        const bounds=region.getBoundingClientRect(), viewport=canvas.getBoundingClientRect();
        if(bounds.top<viewport.top+64||bounds.bottom>viewport.bottom){
          const top=bounds.top-viewport.top+canvas.scrollTop;
          canvas.scrollTo({top:Math.max(0,top-64)});
        }
      }
    });
  }
  function selectPreview(name:string){selectSection(name);}
  function focusHeading(){requestAnimationFrame(()=>document.getElementById(id+"-editor-heading")?.focus());}
  function openEntry(id:number){setEntry(id);focusHeading();}
  function closeEntry(){setEntry(null);focusHeading();}
  function openDesign(name:DesignGroup){setDesign(name);setCandidate(draft.template);focusHeading();}
  function back(){
    if(entry!==null){closeEntry();return;}
    setSection("");setDesign("");requestAnimationFrame(()=>{document.getElementById(id+"-editor")?.scrollTo({top:0});focusHeading();});
  }
  function move<T>(items:T[],index:number,delta:number):T[]{
    const next=[...items];[next[index],next[index+delta]]=[next[index+delta],next[index]];return next;
  }
  async function download(format:"pdf"|"docx"){
    if(validation||busy)return;
    setBusy(true);setStatus("");
    try{
      const blob=await (format==="pdf"?exportCareerPdf(draft,letter):exportCareerDocx(draft,letter));
      const url=URL.createObjectURL(blob),a=document.createElement("a");
      a.href=url;a.download=(letter?"cover-letter":"resume")+"."+format;a.click();
      window.setTimeout(()=>URL.revokeObjectURL(url),30000);setStatus("Download prepared.");
    }catch(e){setStatus(e instanceof Error?e.message:"Export failed. Try again.");}
    finally{setBusy(false);}
  }
  function field(key:keyof CareerDraft,label:string,multiline=false){
    const value=draft[key] as string;
    return <label key={key}>{label}{multiline?
      <textarea value={value} maxLength={4000} onChange={e=>change(key,e.target.value)}/>:
      <input value={value} maxLength={400} onChange={e=>change(key,e.target.value)}/>}</label>;
  }
  function navRow(name:string,detail:string,Icon:LucideIcon,onClick:()=>void){
    return <button key={name} type="button" className={styles.navRow} onClick={onClick}>
      <Icon size={20} aria-hidden/><span><strong>{name}</strong><small>{detail}</small></span><ChevronRight size={18} aria-hidden/>
    </button>;
  }
  function heading(name:string){return <h2 id={id+"-editor-heading"} tabIndex={-1}>{name}</h2>;}
  function writeEditor():ReactNode {
    if(!section)return <>{heading(letter?"Letter sections":"Résumé sections")}
      {(letter?letterGroups:["Personal details",...resumeSections]).map(name=>{
        const Icon=sectionIcons[name];
        let detail:string;
        if(letter){
          const keys=letterFields[name].map(f=>f[0]);
          detail=keys.filter(k=>typeof draft[k]==="string"&&(draft[k] as string).trim()).length+" fields completed";
        }else if(name==="Personal details")detail=draft.name||"Name and contact";
        else if(name==="Professional summary")detail=draft.summary?"Summary added":"No summary yet";
        else detail=draft.sections[name].length+" entries";
        return navRow(name,detail,Icon,()=>selectSection(name));
      })}</>;
    const title=entry!==null?"Edit entry":section;
    const backLabel=entry!==null?"Back to entries":letter?"Back to letter sections":"Back to résumé sections";
    const backButton=<button type="button" className={styles.back} onClick={back}><ArrowLeft size={17}/>{backLabel}</button>;
    if(letter)return <>{backButton}{heading(title)}
      {section==="Letter content"?<>
        <p className="text-sm text-muted-foreground" role="status">Letter body · {words} words</p>
        {pages.length>1&&<p className={styles.notice}>This letter spans {pages.length} pages. You can still export it.</p>}
        <details><summary className="cursor-pointer">Writing prompts</summary>
          <ul className="list-disc pl-5 text-sm text-muted-foreground">{prompts.map((prompt,i)=><li key={prompt}>
            {letterFields[section][i][1]} · {prompt}{i===0&&draft.position.trim()?" Consider the "+draft.position+" role.":""}
          </li>)}</ul></details>
        {letterFields[section].map(([key,label,multi])=>field(key,label,multi))}
      </>:letterFields[section].map(([key,label,multi])=>field(key,label,multi))}
    </>;
    if(section==="Personal details")return <>{backButton}{heading(section)}{field("name","Name")}{field("contact","Contact information",true)}</>;
    if(section==="Professional summary")return <>{backButton}{heading(section)}{field("summary","Professional summary",true)}</>;
    const items=draft.sections[section]??[];
    const editing=items.find(v=>v.id===entry);
    if(editing)return <>{backButton}{heading(title)}
      <label>{section==="Custom sections"?"Section title":"Entry title"}<input maxLength={400} value={editing.text}
        onChange={e=>entries(section,list=>list.map(v=>v.id===entry?{...v,text:e.target.value}:v))}/></label>
      <label>Details<textarea maxLength={4000} value={editing.detail}
        onChange={e=>entries(section,list=>list.map(v=>v.id===entry?{...v,detail:e.target.value}:v))}/></label>
      <button type="button" onClick={closeEntry}>Done</button>
    </>;
    return <>{backButton}{heading(section)}
      {items.map((v,i)=><div key={v.id} className={styles.entryRow}>
        <strong>{v.text||"Untitled entry"}</strong>
        <div className={styles.actions}>
          <button type="button" onClick={()=>openEntry(v.id)}><Pencil size={16}/>Edit entry</button>
          <button type="button" aria-label={`Move entry ${i+1} up`} disabled={!i} onClick={()=>entries(section,list=>move(list,i,-1))}><ArrowUp size={16}/></button>
          <button type="button" aria-label={`Move entry ${i+1} down`} disabled={i===items.length-1} onClick={()=>entries(section,list=>move(list,i,1))}><ArrowDown size={16}/></button>
          <button type="button" aria-label={`Remove entry ${i+1}`} onClick={()=>entries(section,list=>list.filter(e=>e.id!==v.id))}><Trash2 size={16}/></button>
        </div>
      </div>)}
      <button type="button" disabled={items.length>=12} onClick={()=>{
        const next=Math.max(0,...items.map(v=>v.id))+1;
        entries(section,list=>[...list,{id:next,text:"",detail:""}]);openEntry(next);
      }}><Plus size={16}/>Add entry</button>
      <small>{items.length} of 12 entries</small>
    </>;
  }
  function designEditor():ReactNode {
    const available=letter?designGroups.slice(0,4):designGroups;
    if(!design)return <>{heading("Document design")}
      {available.map((name,i)=>navRow(name,"Adjust "+name.toLowerCase(),designIcons[i],()=>openDesign(name)))}
      <button type="button" onClick={()=>{setDraft(d=>resetCareerDesign(d,letter));setStatus("Design reset.");}}><RotateCcw size={16}/>Reset design</button>
    </>;
    return <>
      <button type="button" className={styles.back} onClick={back}><ArrowLeft size={17}/>Back to design</button>
      {heading(design)}
      {design==="Template"&&<>
        <p className="text-sm text-muted-foreground">Preview a template, then apply it to your document.</p>
        {(letter?templates.letter:templates.resume).map(name=><button key={name} type="button"
          className={styles.template} aria-pressed={candidate===name} onClick={()=>setCandidate(name)}>
          <MiniTemplate template={name} letter={letter} measure={measure}/>
          <strong>{name}</strong><small>{name==="Contemporary"?"Two-column":"Single-column"}{draft.template===name?" · Applied":""}</small>
        </button>)}
        {candidate==="Contemporary"&&<p className="text-sm">Two columns may be less suitable for automated résumé parsing.</p>}
        <button type="button" disabled={candidate===draft.template} onClick={()=>change("template",candidate)}>Apply template</button>
      </>}
      {design==="Typography"&&<>
        {([["size","Body text size",9,14,1,"pt"],["headingSize","Heading size",12,22,1,"pt"],
          ["lineSpacing","Line spacing",1.1,1.8,.05,"×"]] as const).map(([key,label,min,max,step,unit])=>
          <label key={key}>{label}<input type="range" min={min} max={max} step={step} value={draft[key]}
            onChange={e=>change(key,Number(e.target.value))}/><span>{draft[key]} {unit}</span></label>)}
      </>}
      {design==="Color"&&<>
        <div className={styles.actions}>{presets.map(([name,color])=><button type="button" key={name}
          aria-pressed={draft.accent===color} onClick={()=>change("accent",color)}>
          <span className={styles.swatch} style={{background:color}}/>{name}</button>)}</div>
        <label>Custom accent color<input type="color" value={draft.accent} onChange={e=>change("accent",readableAccent(e.target.value))}/></label>
        <small>Colors are adjusted for readable contrast on white paper.</small>
      </>}
      {design==="Page"&&<>
        <label>Paper<select aria-label="Paper" value={draft.paper} onChange={e=>change("paper",e.target.value as CareerDraft["paper"])}>
          {["A4","US Letter"].map(v=><option key={v}>{v}</option>)}</select></label>
        <label>Margins<select aria-label="Margins" value={draft.margin} onChange={e=>change("margin",e.target.value as CareerDraft["margin"])}>
          {Object.entries(margins).map(([v,n])=><option key={v} value={v}>{v} · {n} pt</option>)}</select></label>
        <label>Spacing<select aria-label="Spacing" value={draft.spacing} onChange={e=>change("spacing",e.target.value as CareerDraft["spacing"])}>
          {Object.keys(spacings).map(v=><option key={v}>{v}</option>)}</select></label>
        <p role="status">{pages.length} {pages.length===1?"page":"pages"}</p>
      </>}
      {design==="Layout"&&<>
        <p>Personal details always remain visible.</p>
        {draft.sectionOrder.map((name,i)=><div key={name} className={styles.entryRow}>
          <label className={styles.check}><input type="checkbox" checked={!draft.hiddenSections.includes(name)}
            onChange={e=>change("hiddenSections",e.target.checked?draft.hiddenSections.filter(s=>s!==name):[...draft.hiddenSections,name])}/>{name}</label>
          <div className={styles.actions}>
            <button type="button" aria-label={`Move ${name} up`} disabled={!i} onClick={()=>change("sectionOrder",move(draft.sectionOrder,i,-1))}><ArrowUp size={16}/></button>
            <button type="button" aria-label={`Move ${name} down`} disabled={i===draft.sectionOrder.length-1}
              onClick={()=>change("sectionOrder",move(draft.sectionOrder,i,1))}><ArrowDown size={16}/></button>
          </div>
        </div>)}
      </>}
      <button type="button" className={styles.back} onClick={()=>{setDesign("");}}><ArrowLeft size={16}/>Design groups</button>
    </>;
  }
  return <TextWorkspace id={id}>
    <section className={`workbench ${styles.workspace}`}>
      <div className={styles.layout}>
        <div className={styles.toolbar}>
          <SegmentedTabs label="Document mode" options={["Write","Design"] as const} value={mode}
            onChange={v=>{setMode(v);setPane("Edit");}} id={id+"-mode-"} panel={id+"-editor"} ribbon/>
          <div className={styles.actions}>
            <button type="button" disabled={!!validation||busy||!fontReady} onClick={()=>void download("pdf")}><FileDown size={16}/>Export PDF</button>
            <button type="button" disabled={!!validation||busy} onClick={()=>void download("docx")}><FileDown size={16}/>Export DOCX</button>
            {letter&&<Copy value={text} label="Copy plain text"/>}
          </div>
        </div>
        {(validation||status)&&<p className="text-sm text-muted-foreground" role="status">{status||validation}</p>}
        <div className={styles.mobileNav}>
          {(["Edit","Preview"] as const).map(p=><button key={p} type="button" aria-pressed={pane===p} onClick={()=>setPane(p)}>{p}</button>)}
        </div>
        <div className={styles.panes}>
          <div id={id+"-editor"} className={styles.editor} data-pane={pane} role="tabpanel"
            aria-labelledby={id+"-mode-"+(mode==="Write"?0:1)}>
            {mode==="Write"?writeEditor():designEditor()}
          </div>
          <div id={id+"-canvas"} ref={preview} className={styles.preview} data-pane={pane} aria-label="Document canvas">
            <div className={styles.previewToolbar}>
              <button type="button" aria-label="Zoom out" disabled={currentZoom<=10} onClick={()=>setZoom(Math.max(10,currentZoom-10))}><ZoomOut size={18}/></button>
              <span aria-live="polite">{currentZoom}%</span>
              <button type="button" aria-label="Zoom in" disabled={currentZoom>=200} onClick={()=>setZoom(Math.min(200,currentZoom+10))}><ZoomIn size={18}/></button>
              <button type="button" onClick={()=>setZoom(null)}><Scan size={17}/>Fit page</button>
            </div>
            {!hasContent&&<p className={styles.empty}>Enter details to preview your document.</p>}
            {hasContent&&pages.map((sheet,i)=><figure key={i} className={styles.page} style={{width:sheet.width*scale}}>
              <div className={styles.paper}><SheetDrawing sheet={sheet} accent={readableAccent(draft.accent)}
                selected={mode==="Write"?section:undefined} onSelect={selectPreview}/></div>
              <figcaption>Page {i+1} of {pages.length}</figcaption>
            </figure>)}
          </div>
        </div>
        <p className="text-sm text-muted-foreground">Preview uses standard Helvetica metrics. Unsupported PDF characters may render approximately here. DOCX remains editable and pagination can vary by editor. PDF requires supported characters. Documents are limited to 30,000 characters.</p>
      </div>
    </section>
  </TextWorkspace>;
}
