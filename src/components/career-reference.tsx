"use client";
import { useState } from "react";
import { TextWorkspace } from "./text-workspace";
import { Panel } from "./workbench";
import { SegmentedTabs } from "./segmented";
import { useToolReset } from "./batch4/use-tool-reset";
import { boards, software, courses, articles, books, boardGroups, softwareGroups, courseGroups, readingGroups, safeResourceUrl } from "@/lib/career-resources";
import { glossary, glossaryGroups } from "@/lib/career-glossary";
import { interviewGroups, starGuide } from "@/lib/career-interviews";

type Row = {id:string;title:string;category:string;description:string;url?:string;detail?:string;author?:string;verifiedOn?:string;expansion?:string;certificate?:string;learning?:string;restrictions?:string;duration?:string;difficulty?:string};
const sections: Record<string,readonly string[]> = {
  "job-search":["Job Boards","Interview Questions"],
  "on-the-job":["Glossary","Work Software"],
  "learning-certificates":["Courses"],
  "suggested-reading":["Articles","Books"]
};
const interviewRows:Row[] = Object.entries(interviewGroups).flatMap(([category,questions])=>questions.map((title,i)=>({
  id:category+i,title,category,description:"Use a real example when available. Describe the situation, your responsibility, your actions and the outcome. For hypothetical questions, explain the steps you would take."
})));
const datasets:Record<string,readonly Row[]> = {"Job Boards":boards,"Interview Questions":interviewRows,Glossary:glossary,"Work Software":software,Courses:courses,Articles:articles,Books:books};
const groups:Record<string,readonly string[]> = {"Job Boards":boardGroups,"Interview Questions":Object.keys(interviewGroups),Glossary:glossaryGroups,"Work Software":softwareGroups,Courses:courseGroups,Articles:readingGroups,Books:readingGroups};

export function matchesCareerRow(row:Row,query:string,category:string,certificate:string,learning="") {
  const text=[row.title,row.category,row.description,row.expansion,row.author,row.detail,row.certificate,row.restrictions].filter(Boolean).join(" ").toLocaleLowerCase();
  return (!query.trim() || text.includes(query.trim().toLocaleLowerCase())) && (!category || row.category===category) && (!certificate || row.certificate===certificate) && (!learning || row.learning===learning);
}
export default function CareerReference({id}:{id:string}) {
  const tabs=sections[id];
  const [section,setSection]=useState(tabs[0]),[query,setQuery]=useState(""),[category,setCategory]=useState(""),[certificate,setCertificate]=useState("");
  const [learning,setLearning]=useState("");
  function clearFilters(){setQuery("");setCategory("");setCertificate("");setLearning("");}
  useToolReset(id,()=>{setSection(tabs[0]);clearFilters();});
  const rows=datasets[section].filter(row=>matchesCareerRow(row,query,category,certificate,learning));
  return <TextWorkspace id={id}>
    <Panel>
      {tabs.length>1 && <SegmentedTabs label="Reference sections" options={tabs} value={section} onChange={next=>{setSection(next);clearFilters();}} id="career-tab-" panel="career-panel"/>}
      <div id="career-panel" role={tabs.length>1?"tabpanel":undefined} aria-labelledby={tabs.length>1?"career-tab-"+tabs.indexOf(section):undefined} className="grid min-w-0 gap-4">
        <h2>{section}</h2>
        {section==="Interview Questions" && <section className="panel grid gap-2 p-4">
          <h3>STAR response method</h3><dl>{starGuide.map(([term,description])=><div key={term}><dt className="font-semibold">{term}</dt><dd>{description}</dd></div>)}</dl>
          <p>Practice framework: “In [situation], I needed to [task]. I [actions]. The result was [outcome or lesson].” Use only details you can support.</p>
        </section>}
        <div className="grid min-w-0 gap-3 md:grid-cols-2">
          <label>Search {section.toLowerCase()}<input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
          <label>Category<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>
            {groups[section].map(g=><option key={g}>{g}</option>)}</select></label>
          {section==="Courses" && <><label>Learning cost<select value={learning} onChange={e=>setLearning(e.target.value)}><option value="">All costs</option>
            {["Free","Subscription","Free trial"].map(c=><option key={c}>{c}</option>)}</select></label>
            <label>Certificate<select value={certificate} onChange={e=>setCertificate(e.target.value)}><option value="">All certificates</option>
            {["Free certificate","Paid certificate","Subscription-required certification","No certificate","Certificate conditions vary"].map(c=><option key={c}>{c}</option>)}</select></label></>}
        </div>
        <p role="status">{rows.length} results</p>
        {!rows.length && <div className="panel p-4"><p>No matching results.</p><button type="button" onClick={clearFilters}>Clear filters</button></div>}
        <div className="grid min-w-0 gap-3">
          {rows.map(row=>section==="Interview Questions" ?
            <details className="panel p-4" key={row.id}><summary className="cursor-pointer font-semibold">{row.title}</summary>
              <p className="mt-2">{row.category}</p><p>{row.description}</p></details> :
            <article className="panel grid min-w-0 gap-2 p-4" key={row.id}>
              <h3 className="break-words">{row.title}</h3><p className="text-sm text-muted-foreground">{row.category}{row.expansion && " · "+row.expansion}{row.author && " · "+row.author}</p>
              <p>{row.description}</p>{row.detail && <p>{row.detail}</p>}
              {row.certificate && <p>Learning: {row.learning} · {row.certificate}</p>}
              {row.duration && <p>Duration: {row.duration}</p>}{row.difficulty && <p>Difficulty: {row.difficulty}</p>}
              {row.restrictions && <p>{row.restrictions}</p>}
              {row.url && safeResourceUrl(row.url) && <a className="text-link break-words" href={row.url} target="_blank" rel="noopener noreferrer">Visit source <span className="sr-only">for {row.title} (opens in new tab)</span></a>}
              {row.verifiedOn && <small className="text-muted-foreground">Source checked {row.verifiedOn}</small>}
            </article>)}
        </div>
      </div>
    </Panel>
  </TextWorkspace>;
}
