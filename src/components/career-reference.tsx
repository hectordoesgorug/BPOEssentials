"use client";
import { useEffect, useRef, useState } from "react";
import { BookOpen, BriefcaseBusiness, Award, Wallet, ListFilter, type LucideIcon } from "lucide-react";
import { TextWorkspace } from "./text-workspace";
import { Panel } from "./workbench";
import { SegmentedTabs } from "./segmented";
import { useToolReset } from "./batch4/use-tool-reset";
import { boards, software, courses, articles, books, boardGroups, softwareGroups, courseGroups, readingGroups, safeResourceUrl } from "@/lib/career-resources";
import { glossary, glossaryGroups } from "@/lib/career-glossary";
import { interviewGroups, starGuide } from "@/lib/career-interviews";
import { interviewGuidance } from "@/lib/career-interview-guidance";

type Row = {id:string;title:string;category:string;description:string;url?:string;detail?:string;author?:string;verifiedOn?:string;expansion?:string;certificate?:string;learning?:string;restrictions?:string;duration?:string;difficulty?:string;sourceNote?:string;kind?:string;guidance?:readonly [string,string,string]};
const sections: Record<string,readonly string[]> = {
  "job-search":["Job Boards","Interview Questions"],
  "on-the-job":["Glossary","Work Software"],
  "learning-certificates":["Courses"],
  "suggested-reading":["Articles","Books"]
};
const interviewRows:Row[] = Object.entries(interviewGroups).flatMap(([category,questions])=>questions.map((title,i)=>({
  id:category+i,title,category,description:"",guidance:interviewGuidance[category][i]
})));
const datasets:Record<string,readonly Row[]> = {"Job Boards":boards,"Interview Questions":interviewRows,Glossary:glossary,"Work Software":software,Courses:courses,Articles:articles,Books:books};
const groups:Record<string,readonly string[]> = {"Job Boards":boardGroups,"Interview Questions":Object.keys(interviewGroups),Glossary:glossaryGroups,"Work Software":softwareGroups,Courses:courseGroups,Articles:readingGroups,Books:readingGroups};
const disclaimer="BPO Essentials is an independent resource and is not affiliated with, sponsored by, or endorsed by the organizations listed. All third-party trademarks belong to their respective owners.";
const groupTones=["tone-teal","tone-blue","tone-violet","tone-amber","tone-rose","tone-green","tone-cyan","tone-orange","tone-indigo","tone-slate"];
const starTones=["tone-blue","tone-violet","tone-amber","tone-green"];

export function matchesCareerRow(row:Row,query:string,category:string,certificate:string,learning="") {
  const text=[row.title,row.category,row.description,row.expansion,row.author,row.detail,row.certificate,row.restrictions,row.kind].filter(Boolean).join(" ").toLocaleLowerCase();
  return (!query.trim() || text.includes(query.trim().toLocaleLowerCase())) && (!category || row.category===category) && (!certificate || row.certificate===certificate) && (!learning || row.learning===learning);
}
function FilterMenu({label,icon:Icon,options,value,onChange}:{label:string;icon:LucideIcon;options:readonly string[];value:string;onChange:(v:string)=>void}) {
  const [open,setOpen]=useState(false);
  const trigger=useRef<HTMLButtonElement>(null), menu=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(open){const items=menu.current?.querySelectorAll<HTMLButtonElement>("button");(menu.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')??items?.[0])?.focus();}},[open]);
  return <div className="relative" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}}
    onKeyDown={e=>{
      if(e.key==="Escape"&&open){e.preventDefault();setOpen(false);trigger.current?.focus();return;}
      if(!open||!["ArrowDown","ArrowUp","Home","End"].includes(e.key))return;
      e.preventDefault();const items=Array.from(menu.current?.querySelectorAll("button")??[]);
      const i=items.indexOf(document.activeElement as HTMLButtonElement);
      items[e.key==="Home"?0:e.key==="End"?items.length-1:(i+(e.key==="ArrowDown"?1:-1)+items.length)%items.length]?.focus();
    }}>
    <button ref={trigger} type="button" title={label} aria-label={label+(value?": "+value:"")} aria-haspopup="menu" aria-expanded={open}
      className={"inline-flex min-h-11 items-center gap-2 "+(value?"border-accent bg-selected font-semibold":"")}
      onClick={()=>setOpen(!open)}><Icon size={18} aria-hidden/>{label}{value&&<span className="text-xs">· {value}</span>}</button>
    {open&&<div ref={menu} role="menu" aria-label={label} className="batch1-download-menu z-20 max-w-[min(20rem,80vw)]">
      {["",...options].map(option=><button type="button" role="menuitemradio" aria-checked={value===option} key={option}
        onClick={()=>{onChange(option);setOpen(false);trigger.current?.focus();}}>{option||"All"}</button>)}
    </div>}
  </div>;
}
function StarGuide(){
  return <section className="panel grid gap-4 p-4 sm:p-5">
    <h3 className="text-xl font-bold">STAR response method</h3>
    <dl className="grid gap-3 @[36rem]:grid-cols-4">
      {starGuide.map(([term,description],i)=><div key={term} className={`career-tone career-star ${starTones[i]} rounded-lg border p-3`}>
        <dt className="flex items-center gap-2 font-semibold"><span className="career-star-letter" aria-hidden>{term[0]}</span>{term}</dt>
        <dd className="mt-2 text-sm">{description}</dd>
      </div>)}
    </dl>
    <p><strong>Practice framework</strong> “In [situation], I needed to [task]. I [actions]. The result was [outcome or lesson].” Use only details you can support.</p>
  </section>;
}
export default function CareerReference({id}:{id:string}) {
  const tabs=sections[id];
  const [section,setSection]=useState(tabs[0]),[query,setQuery]=useState(""),[category,setCategory]=useState(""),[certificate,setCertificate]=useState("");
  const [learning,setLearning]=useState("");
  function clearFilters(){setQuery("");setCategory("");setCertificate("");setLearning("");}
  useToolReset(id,()=>{setSection(tabs[0]);clearFilters();});
  const rows=datasets[section].filter(row=>matchesCareerRow(row,query,category,certificate,learning));
  const Icon=section==="Job Boards"?BriefcaseBusiness:section==="Courses"?Award:BookOpen;
  function card(row:Row){
    if(section==="Interview Questions")return <details className="panel career-card min-w-0 p-4" key={row.id}>
      <summary className="career-card-title cursor-pointer font-semibold">{row.title}</summary>
      {row.guidance&&<dl className="mt-3 grid gap-2">
        {row.guidance.map((text,i)=><div key={i}><dt className="font-semibold">{(row.category==="Questions to ask interviewers"?["Purpose","How to ask","Listen for"]:["What is evaluated","Response approach","What to highlight"])[i]}</dt><dd>{text}</dd></div>)}
      </dl>}
    </details>;
    return <article className="panel career-card grid min-w-0 content-start gap-2 p-4" key={row.id}>
      <div className="flex min-w-0 items-start gap-2"><Icon size={20} aria-hidden className="career-card-icon mt-1 shrink-0"/>
        <h4 className="career-card-title min-w-0 break-words text-lg font-bold">{row.title}</h4></div>
      <p className="text-sm text-muted-foreground">{row.category}{row.author&&" · "+row.author}</p>
      {row.expansion&&<p className="font-semibold">{row.expansion}</p>}
      <p>{row.description}</p>{row.detail&&<p>{row.detail}</p>}
      {row.kind&&<p className="inline-flex items-center gap-2 text-sm font-medium">{row.kind}</p>}
      {row.certificate&&<p>Learning: {row.learning} · {row.certificate}</p>}
      {row.duration&&<p>Duration: {row.duration}</p>}{row.difficulty&&<p>Difficulty: {row.difficulty}</p>}
      {row.restrictions&&<p>{row.restrictions}</p>}
      {row.url&&safeResourceUrl(row.url)&&<a className="career-link min-w-0 [overflow-wrap:anywhere]" href={row.url} target="_blank" rel="noopener noreferrer">
        {row.url}<span className="sr-only"> (opens in new tab)</span></a>}
      {row.sourceNote&&<p className="text-sm text-muted-foreground">{row.sourceNote}</p>}
      {row.verifiedOn&&<small className="text-muted-foreground">{row.sourceNote?"Provider reviewed":"Source checked"} {row.verifiedOn}</small>}
    </article>;
  }
  return <TextWorkspace id={id}>
    <Panel className="career-reference">
      {tabs.length>1&&<SegmentedTabs ribbon label="Reference sections" options={tabs} value={section} onChange={next=>{setSection(next);clearFilters();}} id="career-tab-" panel="career-panel"/>}
      <div id="career-panel" role={tabs.length>1?"tabpanel":undefined} aria-labelledby={tabs.length>1?"career-tab-"+tabs.indexOf(section):undefined} className="grid min-w-0 gap-4">
        <h2>{section}</h2>
        {section==="Interview Questions"&&<StarGuide/>}
        <div className="career-filters flex min-w-0 flex-wrap items-end gap-3">
          {section==="Glossary"&&<label className="min-w-0 basis-full grow @[54rem]:basis-0">Search glossary<input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>}
          {section==="Courses"?<>
            <FilterMenu label="Category" icon={ListFilter} options={courseGroups} value={category} onChange={setCategory}/>
            <FilterMenu label="Learning cost" icon={Wallet} options={["Free","Subscription","Free trial","Varies","Unavailable"]} value={learning} onChange={setLearning}/>
            <FilterMenu label="Certificate" icon={Award} options={["Free certificate","Paid certificate","Subscription-required certification","No certificate","Certificate conditions vary","Unavailable"]} value={certificate} onChange={setCertificate}/>
          </>:<FilterMenu label="Category" icon={ListFilter} options={groups[section]} value={category} onChange={setCategory}/>}
        </div>
        <p role="status">{rows.length} results</p>
        {!rows.length&&<div className="panel p-4"><p>No matching results.</p><button type="button" onClick={clearFilters}>Clear filters</button></div>}
        {groups[section].map((group,i)=>{
          const matches=rows.filter(row=>row.category===group);
          if(!matches.length)return null;
          return <section key={group} className={`career-tone ${groupTones[i%groupTones.length]} grid min-w-0 gap-3`}>
            <h3 className="career-group-title text-lg font-semibold">{group}</h3>
            <div className={"grid min-w-0 gap-3 @[54rem]:grid-cols-2 "+(section==="Interview Questions"?"items-start":"")}>{matches.map(card)}</div>
          </section>;
        })}
      </div>
      <p className="border-t border-control pt-4 text-sm text-muted-foreground">{disclaimer}</p>
    </Panel>
  </TextWorkspace>;
}
