"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Award, BriefcaseBusiness, ChevronRight, FileDown, FileText, GraduationCap, Languages, LayoutList, ListChecks, Mail, Palette, Pencil, Plus, RotateCcw, SlidersHorizontal, Trash2, Trophy, UserRound, Wrench, Save, FolderOpen, type LucideIcon } from "lucide-react";
import { PreviewToolbar } from "./preview-toolbar";
import { TextWorkspace } from "./text-workspace";
import { Copy } from "./workbench";
import { useToolReset } from "./batch4/use-tool-reset";
import { SegmentedTabs } from "./segmented";
import {
  careerValidation, emptyCareer, resumeSections, letterGroups, templates, margins, spacings,
  careerBlocks, plainCareer, layoutCareer, pdfFonts, exportCareerPdf, exportCareerDocx, resetCareerDesign, readableAccent,
  emptyEntry, dateLabel, type Contact, type Entry, type CareerDraft, type Measure, type Sheet
} from "@/lib/career-documents";
import { draftFileLimit, hasCareerChanges, parseCareerDraft, serializeCareerDraft } from "@/lib/career-drafts";
import { useCareerSession } from "./career-session";
import styles from "./career-builder.module.css";

const fallback:Measure=(text,size)=>Array.from(text).length*size*.58;
const sectionIcons:Record<string,LucideIcon>={
  "Personal details":UserRound,"Professional summary":FileText,"Work experience":BriefcaseBusiness,
  Education:GraduationCap,Skills:ListChecks,"Certifications and training":Award,Languages,
  "Projects and portfolio":Wrench,"Awards and achievements":Trophy,"Custom sections":LayoutList,
  Sender:UserRound,"Recipient & date":Mail,"Letter content":FileText,"Greeting & sign-off":Pencil
};
const letterFields:Record<string,readonly (readonly [keyof CareerDraft,string,boolean?])[]>={
  Sender:[["name","Name"]],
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
const contactFields:readonly [keyof Contact,string][]=[["email","Email"],["phone","Phone number"],["location","Location"],
  ["linkedin","LinkedIn URL"],["website","Website or portfolio URL"],["additional","Additional contact information"]];
type EntryField=Exclude<keyof Entry,"id">;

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
function sampleCareer(template:string,letter:boolean):CareerDraft {
  const sample={...emptyCareer(letter),template,name:"Alex Rivera",contact:{...emptyCareer(letter).contact,email:"alex@example.test",location:"Manila"},
    summary:"Customer support professional with experience coordinating service requests.",
    recipient:"Hiring team",company:"Example Services",position:"Support Specialist",date:"December 2026",
    salutation:"Dear hiring team,",opening:"I am interested in the Support Specialist role at Example Services.",
    experience:"I have supported customers, documented solutions and coordinated follow-up with colleagues.",
    motivation:"I value clear communication and reliable service.",closing:"Thank you for your consideration.",signoff:"Alex Rivera"};
  sample.sections["Work experience"]=[
    {id:1,text:"Support specialist",employer:"Example Services",location:"Manila",start:"2021-02",end:"",current:true,
      detail:"Resolved customer requests and documented outcomes.\nCoordinated follow-up with the team.\nMaintained service guides for common account questions."},
    {id:2,text:"Service associate",employer:"Harbor Support",location:"Quezon City",start:"2018-06",end:"2021-01",current:false,
      detail:"Guided customers through account questions and tracked open requests.\nPrepared handoff notes for the next shift and reviewed outstanding cases."},
    {id:3,text:"Team coordinator",employer:"Northstar Services",location:"Manila",start:"2016-01",end:"2018-05",current:false,
      detail:"Organized daily assignments and reviewed service records.\nHelped colleagues find reference material and prepared weekly summaries."}
  ];
  sample.sections.Education=[{id:4,text:"Example University",degree:"Bachelor of Arts",field:"Communication",
    start:"2012-06",end:"2016-04",detail:"Student service committee member."}];
  sample.sections.Skills=[{id:5,text:"Case management",detail:"Service reporting and customer communication"}];
  sample.sections["Certifications and training"]=[{id:6,text:"Service operations training",issuer:"Example Institute",awarded:"2022-08",detail:""}];
  sample.sections.Languages=[{id:7,text:"English and Filipino",detail:""}];
  return sample;
}
function MiniTemplate({template,letter,measure}:{template:string;letter:boolean;measure:Measure}){
  const sample=sampleCareer(template,letter),sheet=layoutCareer(sample,letter,measure)[0];
  return <div className={styles.miniSheet} aria-hidden><SheetDrawing sheet={sheet} accent={sample.accent}/></div>;
}
export default function CareerBuilder({letter=false}:{letter?:boolean}) {
  const id=letter?"cover-letter-builder":"resume-builder";
  const {draft,setDraft,unsaved,establishBaseline}=useCareerSession(letter);
  const [measure,setMeasure]=useState<Measure>(()=>fallback);
  const [fontReady,setFontReady]=useState(false);
  const [status,setStatus]=useState(""),[busy,setBusy]=useState(false);
  const [mode,setMode]=useState<"Write"|"Design">("Write");
  const [pane,setPane]=useState<"Edit"|"Preview">("Edit");
  const [section,setSection]=useState(""),[entry,setEntry]=useState<number|null>(null);
  const [design,setDesign]=useState<DesignGroup|"">("");
  const [candidate,setCandidate]=useState("");
  const [zoom,setZoom]=useState<number|null>(null),[fitMode,setFitMode]=useState<"page"|"width"|"manual">("page");
  const [fit,setFit]=useState({page:60,width:60}),[workspaceHeight,setWorkspaceHeight]=useState(400);
  const [paneHeight,setPaneHeight]=useState(320);
  const [pending,setPending]=useState<CareerDraft|null>(null);
  const loadRequest=useRef(0),currentDraft=useRef(draft);
  const preview=useRef<HTMLDivElement>(null),workspace=useRef<HTMLElement>(null),previewBar=useRef<HTMLDivElement>(null);
  const panesRef=useRef<HTMLDivElement>(null),noteRef=useRef<HTMLParagraphElement>(null);
  const pages=useMemo(()=>layoutCareer(draft,letter,measure),[draft,letter,measure]);
  const samplePreview=mode==="Design"&&design==="Template";
  const samplePages=useMemo(()=>layoutCareer(sampleCareer(candidate||draft.template,letter),letter,measure),[candidate,draft.template,letter,measure]);
  const canvasPages=samplePreview?samplePages:pages;
  const validation=careerValidation(draft,letter);
  const text=plainCareer(draft,letter);
  const words=[draft.opening,draft.experience,draft.motivation,draft.closing].join(" ").trim().split(/\s+/).filter(Boolean).length;
  const hasContent=careerBlocks(draft,letter).length>0;
  const currentZoom=fitMode==="manual"?(zoom??60):fit[fitMode];
  const scale=currentZoom/100*96/72;
  useToolReset(id,()=>{
    loadRequest.current++;
    establishBaseline(emptyCareer(letter));setStatus("");setMode("Write");setPane("Edit");setSection("");setEntry(null);
    setDesign("");setCandidate("");setZoom(null);setFitMode("page");setPending(null);
  });
  useEffect(()=>{currentDraft.current=draft;},[draft]);
  useEffect(()=>()=>{loadRequest.current++;},[]);
  useEffect(()=>{
    let active=true;
    void pdfFonts().then(({regular,bold})=>{
      if(active){setMeasure(()=>((t,s,b)=>{try{return (b?bold:regular).widthOfTextAtSize(t,s);}
        catch{return Array.from(t).length*s*.65;}}) as Measure);setFontReady(true);}
    }).catch(()=>{});
    return ()=>{active=false;};
  },[]);
  useEffect(()=>{
    const node=workspace.current;if(!node)return;
    const update=()=>{
      const top=node.getBoundingClientRect().top+window.scrollY;
      const main=node.closest("main");
      const bottom=main?parseFloat(getComputedStyle(main).paddingBottom)||0:0;
      const available=Math.max(320,Math.floor(window.innerHeight-top-bottom-8));
      setWorkspaceHeight(available);
      const panes=panesRef.current,note=noteRef.current;
      if(panes&&note)setPaneHeight(Math.max(240,Math.floor(available-(panes.getBoundingClientRect().top-node.getBoundingClientRect().top)-note.offsetHeight-24)));
    };
    const observer=new ResizeObserver(update);observer.observe(node);
    if(node.parentElement)observer.observe(node.parentElement);
    if(noteRef.current)observer.observe(noteRef.current);
    window.addEventListener("resize",update);update();
    return ()=>{observer.disconnect();window.removeEventListener("resize",update);};
  },[]);
  useEffect(()=>{
    const node=preview.current,bar=previewBar.current;if(!node||!bar)return;
    const update=()=>{
      if(!node.clientWidth||!node.clientHeight)return;
      const page=canvasPages[0];
      const css=getComputedStyle(node),padX=parseFloat(css.paddingLeft)+parseFloat(css.paddingRight);
      const padY=parseFloat(css.paddingTop)+parseFloat(css.paddingBottom);
      const width=Math.max(1,Math.floor((node.clientWidth-padX-2)/(page.width*96/72)*100));
      const height=Math.max(1,Math.floor((node.clientHeight-padY-bar.offsetHeight-56)/(page.height*96/72)*100));
      setFit({width:Math.min(200,width),page:Math.min(200,width,height)});
    };
    const observer=new ResizeObserver(update);observer.observe(node);observer.observe(bar);update();
    return ()=>observer.disconnect();
  },[canvasPages,pane]);
  useEffect(()=>{
    const dialog=document.getElementById(id+"-draft-confirm") as HTMLDialogElement|null;
    if(pending&&!dialog?.open)dialog?.showModal();
    if(!pending&&dialog?.open)dialog.close();
  },[pending,id]);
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
  function saveDraft(){
    try{
      const blob=new Blob([serializeCareerDraft(draft,letter)],{type:"application/json"});
      const url=URL.createObjectURL(blob),a=document.createElement("a");
      a.href=url;a.download=(letter?"cover-letter":"resume")+"-draft.json";a.click();
      window.setTimeout(()=>URL.revokeObjectURL(url),30000);establishBaseline(draft);setStatus("Draft file prepared.");
    }catch(e){setStatus(e instanceof Error?e.message:"Could not save the draft.");}
  }
  function applyDraft(next:CareerDraft){
    establishBaseline(next);setPending(null);setMode("Write");setPane("Edit");setSection("");setEntry(null);
    setDesign("");setCandidate("");setZoom(null);setFitMode("page");setStatus("Draft loaded.");
  }
  async function loadDraft(file?:File){
    if(!file)return;
    const request=++loadRequest.current;
    try{
      if(file.size>draftFileLimit)throw new Error("Draft file exceeds 4 MiB.");
      const next=parseCareerDraft(await file.text(),letter);
      if(request!==loadRequest.current)return;
      if(hasCareerChanges(currentDraft.current,letter))setPending(next);else applyDraft(next);
    }catch(e){if(request===loadRequest.current)setStatus(e instanceof Error?e.message:"Could not read the draft.");}
  }
  function contactEditor(){
    return contactFields.map(([key,label])=><label key={key}>{label}{key==="additional"?" (optional)":""}
      <input type={key==="email"?"email":key==="phone"?"tel":"text"} maxLength={400} value={draft.contact[key]}
        onChange={e=>change("contact",{...draft.contact,[key]:e.target.value})}/></label>);
  }
  function entryField(sectionName:string,item:Entry,key:EntryField,label:string,type:"text"|"month"|"textarea"="text"){
    const update=(value:string)=>entries(sectionName,list=>list.map(v=>v.id===item.id?{...v,[key]:value}:v));
    return <label key={key}>{label}{type==="textarea"?<textarea maxLength={4000} value={String(item[key]??"")} onChange={e=>update(e.target.value)}/>:
      <input type={type} {...(type==="month"?{min:"1000-01",max:"9999-12"}:{})} maxLength={400} value={String(item[key]??"")} onChange={e=>update(e.target.value)}/>}</label>;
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
        else {const count=draft.sections[name].length;detail=count+" "+(count===1?"entry":"entries");}
        return navRow(name,detail,Icon,()=>selectSection(name));
      })}</>;
    const title=entry!==null?section+" > Edit entry":section;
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
      </>:<>{letterFields[section].map(([key,label,multi])=>field(key,label,multi))}{section==="Sender"&&contactEditor()}</>}
    </>;
    if(section==="Personal details")return <>{backButton}{heading(section)}{field("name","Name")}{contactEditor()}</>;
    if(section==="Professional summary")return <>{backButton}{heading(section)}{field("summary","Professional summary",true)}</>;
    const items=draft.sections[section]??[];
    const editing=items.find(v=>v.id===entry);
    if(editing)return <>{backButton}{heading(title)}
      {section==="Work experience"? <>
        {entryField(section,editing,"text","Job title")}{entryField(section,editing,"employer","Employer")}
        {entryField(section,editing,"location","Location")}{entryField(section,editing,"start","Start date","month")}
        <label className={styles.check}><input type="checkbox" checked={!!editing.current} onChange={e=>{
          const current=e.target.checked;entries(section,list=>list.map(v=>v.id===entry?{...v,current,end:current?"":v.end}:v));
        }}/>Current position</label>
        {!editing.current&&entryField(section,editing,"end","End date","month")}
        {entryField(section,editing,"detail","Accomplishments and responsibilities, one per line","textarea")}
      </>:section==="Education"? <>
        {entryField(section,editing,"text","Institution")}{entryField(section,editing,"degree","Degree or qualification")}
        {entryField(section,editing,"field","Field of study")}{entryField(section,editing,"start","Start date","month")}
        {entryField(section,editing,"end","End date","month")}{entryField(section,editing,"detail","Honors and achievements","textarea")}
      </>:section==="Certifications and training"? <>
        {entryField(section,editing,"text","Credential name")}{entryField(section,editing,"issuer","Issuing organization")}
        {entryField(section,editing,"awarded","Date awarded","month")}
      </>:<>{entryField(section,editing,"text",section==="Custom sections"?"Section title":"Entry title")}
        {entryField(section,editing,"detail","Details","textarea")}</>}
      <button type="button" onClick={closeEntry}>Done</button>
    </>;
    return <>{backButton}{heading(section)}
      {items.map((v,i)=><div key={v.id} className={styles.entryCard}>
        <button type="button" className={styles.entryOpen} onClick={()=>openEntry(v.id)}>
          <span><strong>{v.text||v.degree||"Untitled entry"}</strong>
            <small>{[v.employer,v.degree,v.issuer,dateLabel(v.start),v.current?"Present":dateLabel(v.end),dateLabel(v.awarded),v.detail].filter(Boolean).join(" · ")}</small></span>
          <ChevronRight size={16}/></button>
        <div className={styles.actions}>
          <button type="button" aria-label={`Move entry ${i+1} up`} disabled={!i} onClick={()=>entries(section,list=>move(list,i,-1))}><ArrowUp size={16}/></button>
          <button type="button" aria-label={`Move entry ${i+1} down`} disabled={i===items.length-1} onClick={()=>entries(section,list=>move(list,i,1))}><ArrowDown size={16}/></button>
          <button type="button" aria-label={`Remove entry ${i+1}`} onClick={()=>entries(section,list=>list.filter(e=>e.id!==v.id))}><Trash2 size={16}/></button>
        </div>
      </div>)}
      <button type="button" disabled={items.length>=12} onClick={()=>{
        const used=new Set(Object.values(draft.sections).flatMap(list=>list.map(v=>v.id)));
        let next=1;while(used.has(next))next++;
        entries(section,list=>[...list,emptyEntry(section,next)]);openEntry(next);
      }}><Plus size={16}/>Add entry</button>
      <small>{items.length} of 12 {items.length===1?"entry":"entries"}</small>
    </>;
  }
  function designEditor():ReactNode {
    const available=letter?designGroups.slice(0,4):designGroups;
    const summaries:Record<DesignGroup,string>={Template:draft.template,Typography:`${draft.size} pt body · ${draft.headingSize} pt headings`,
      Color:presets.find(([,color])=>color===draft.accent)?.[0]??draft.accent,
      Page:`${draft.paper} · ${draft.margin} margins`,Layout:`${draft.sectionOrder.length-draft.hiddenSections.length} visible sections`};
    if(!design)return <>{heading("Document design")}
      {available.map((name,i)=>navRow(name,summaries[name],designIcons[i],()=>openDesign(name)))}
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
    <section ref={workspace} className={`workbench ${styles.workspace} ${letter?"":styles.resume}`} style={{"--workspace-height":workspaceHeight+"px","--pane-height":paneHeight+"px"} as CSSProperties}>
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
        <div className={styles.draftActions} aria-label="Draft files">
          <button type="button" onClick={saveDraft}><Save size={16}/>Save Draft</button>
          <button type="button" onClick={()=>document.getElementById(id+"-draft-file")?.click()}><FolderOpen size={16}/>Load Draft</button>
          <input id={id+"-draft-file"} type="file" accept=".json,application/json" hidden onChange={e=>{
            const file=e.target.files?.[0];e.target.value="";void loadDraft(file);
          }}/>
          <small>{unsaved?"Unsaved changes. ":""}Drafts stay in this tab until reload or closure. Use Save Draft to keep a file. Draft JSON is not encrypted.</small>
        </div>
        {(validation||status)&&<p className="text-sm text-muted-foreground" role="status">{status||validation}</p>}
        <div className={styles.mobileNav}>
          {(["Edit","Preview"] as const).map(p=><button key={p} type="button" aria-pressed={pane===p} onClick={()=>setPane(p)}>{p}</button>)}
        </div>
        <div ref={panesRef} className={styles.panes}>
          <div id={id+"-editor"} className={styles.editor} data-pane={pane} role="tabpanel"
            aria-labelledby={id+"-mode-"+(mode==="Write"?0:1)}>
            {mode==="Write"?writeEditor():designEditor()}
          </div>
          <div id={id+"-canvas"} ref={preview} className={styles.preview} data-pane={pane} aria-label="Document canvas">
            <div className={styles.previewToolbar}><PreviewToolbar barRef={previewBar} zoom={currentZoom} mode={fitMode}
              onZoom={delta=>{setZoom(Math.max(10,Math.min(200,currentZoom+delta)));setFitMode("manual");}}
              onFit={mode=>{setZoom(null);setFitMode(mode);}}/></div>
            {samplePreview&&<p className="text-sm text-muted-foreground">Synthetic template preview · {candidate}</p>}
            {!samplePreview&&!hasContent&&<figure className={styles.page} style={{width:pages[0].width*scale}}>
              <div className={styles.paper}><svg className={styles.sheetSvg} viewBox={`0 0 ${pages[0].width} ${pages[0].height}`} role="img" aria-label="Empty document preview">
                <text x="50%" y="45%" textAnchor="middle" fill="#536273" fontSize="16">{letter?"Enter your letter details":"Enter your résumé details"}</text>
                <text x="50%" y="48%" textAnchor="middle" fill="#536273" fontSize="12">Your document will appear here.</text>
              </svg></div><figcaption>Page 1</figcaption>
            </figure>}
            {(samplePreview||hasContent)&&canvasPages.map((sheet,i)=><figure key={i} className={styles.page} style={{width:sheet.width*scale}}>
              <div className={styles.paper}><SheetDrawing sheet={sheet} accent={samplePreview?"#245a81":readableAccent(draft.accent)}
                selected={mode==="Write"?section:undefined} onSelect={samplePreview?undefined:selectPreview}/></div>
              <figcaption>Page {i+1} of {canvasPages.length}</figcaption>
            </figure>)}
          </div>
        </div>
        <p ref={noteRef} className="text-sm text-muted-foreground">Preview uses standard Helvetica metrics. Unsupported PDF characters may render approximately here. DOCX remains editable and pagination can vary by editor. PDF requires supported characters. Documents are limited to 30,000 characters.</p>
      </div>
      <dialog id={id+"-draft-confirm"} aria-labelledby={id+"-draft-confirm-title"} className={styles.dialog} onCancel={e=>{e.preventDefault();setPending(null);}}>
        <h2 id={id+"-draft-confirm-title"}>Replace current draft?</h2><p>Loading this file will replace all current document fields and settings.</p>
        <div className={styles.actions}><button type="button" onClick={()=>setPending(null)}>Cancel</button>
          <button type="button" onClick={()=>{if(pending)applyDraft(pending);}}>Replace draft</button></div>
      </dialog>
    </section>
  </TextWorkspace>;
}
