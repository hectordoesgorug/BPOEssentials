"use client";

import { useState } from "react";
import { Panel, attempt } from "../workbench";
import { checkFiles, MiB, mobileLayout } from "@/lib/batch3/files";
import { renameFiles, ruleTypes, type Rule } from "@/lib/batch3/rename";
import { Downloads, JobStatus, Picker, useJob } from "./shared";

export function Renamer() {
  const job = useJob();
  const [files,setFiles] = useState<File[]>([]);
  const [limit,setLimit] = useState(125 * MiB);
  const [sort,setSort] = useState<"input" | "ascending" | "descending">("input");
  const [rules,setRules] = useState<(Rule & {id:number})[]>([]);
  const [next,setNext] = useState(0);
  const preview = attempt(() => renameFiles(files,rules,sort));
  const replace = (index:number, patch:Partial<Rule>) => setRules(current=>current.map((rule,i)=>i===index?{ ...rule,...patch }:rule));

  return <>
    <Panel>
      <Picker label="Source files" multiple disabled={job.busy} onFiles={selected => {
        try {
          const cap = (mobileLayout() ? 60 : 125) * MiB;
          checkFiles(selected,100,cap,cap,true);
          if (files.length && !window.confirm("Replace the current file selection?")) return;
          setFiles(selected); setLimit(cap); job.setError("");
        } catch(error) { job.setError((error as Error).message); }
      }}/>
      <label className="grid gap-1">File order<select value={sort} disabled={job.busy}
        onChange={event=>setSort(event.target.value as typeof sort)}>
        <option value="input">Selection order</option><option value="ascending">Name ascending</option><option value="descending">Name descending</option>
      </select></label>
      <h2 className="text-lg font-semibold">Renaming rules</h2>
      <ol className="grid gap-3">{rules.map((rule,i)=><li key={rule.id} className="grid gap-2 rounded-lg border p-3">
        <label className="grid gap-1">Rule {i+1}<select aria-label={"Rule "+(i+1)} value={rule.kind} disabled={job.busy} onChange={event=>{
          const kind = event.target.value as Rule["kind"];
          replace(i,{ kind,value:kind==="Number"?"1":"",replacement:kind==="Number"?"3":"" });
        }}>{ruleTypes.map(kind=><option key={kind}>{kind}</option>)}</select></label>
        {rule.kind!=="Uppercase" && rule.kind!=="Lowercase" && <label className="grid gap-1">
          {rule.kind==="Number"?"Starting number":rule.kind==="Find and replace"?"Find":rule.kind}
          <input disabled={job.busy} maxLength={240} value={rule.value} onChange={event=>replace(i,{value:event.target.value})}/></label>}
        {(rule.kind==="Number"||rule.kind==="Find and replace") && <label className="grid gap-1">
          {rule.kind==="Number"?"Padding":"Replacement"}
          <input disabled={job.busy} maxLength={240} value={rule.replacement} onChange={event=>replace(i,{replacement:event.target.value})}/></label>}
        <div className="actions">
          <button type="button" disabled={job.busy||i===0} aria-label={"Move rule "+(i+1)+" up"} onClick={()=>setRules(current=>{
            const next=[...current]; [next[i-1],next[i]]=[next[i],next[i-1]]; return next;
          })}>Move up</button>
          <button type="button" disabled={job.busy} aria-label={"Remove rule "+(i+1)} onClick={()=>setRules(current=>current.filter((_,index)=>index!==i))}>Remove</button>
        </div>
      </li>)}</ol>
      <div className="actions"><button type="button" disabled={job.busy||rules.length>=30} onClick={()=>{
        setRules(current=>[...current,{id:next,kind:"Prefix",value:"",replacement:""}]); setNext(next+1);
      }}>Add rule</button></div>
      {preview.error && <p role="alert" className="text-error">{preview.error}</p>}
    </Panel>
    {preview.value?.length ? <Panel><h2 className="text-lg font-semibold">Filename preview</h2>
      <dl className="grid gap-2 break-all">{preview.value.map((item,index)=><div key={index} className="grid gap-1 border-b pb-2 sm:grid-cols-2">
        <dt>{item.file.name}</dt><dd className="font-semibold">{item.name}</dd>
      </div>)}</dl></Panel>:null}
    <Downloads entries={preview.value??[]} limit={limit} job={job}/>
    <JobStatus job={job}/>
  </>;
}
