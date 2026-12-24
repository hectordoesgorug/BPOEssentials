"use client";
import { ClearButton } from "@/components/clear-button";


import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Panel, attempt } from "../workbench";
import { mobileLayout, MiB } from "@/lib/batch3/files";
import { checkRenameFiles, defaultRename, renameLimits, renamePatternFiles, renamePatterns, renameTokens, type RenameOptions } from "@/lib/batch3/rename-pattern";
import { Downloads, JobStatus, Picker, useJob } from "./shared";
import { Segmented } from "../segmented";

export function Renamer(){
  const job=useJob(), patternField=useRef<HTMLInputElement>(null);
  const [sources,setSources]=useState<{id:string;file:File}[]>([]),[now,setNow]=useState(0);
  const files=sources.map(source=>source.file);
  const [options,setOptions]=useState<RenameOptions>(defaultRename);
  const [mobile,setMobile]=useState(false);
  useEffect(()=>{
    const update=()=>setMobile(mobileLayout());
    update();window.addEventListener("resize",update);
    return ()=>window.removeEventListener("resize",update);
  },[]);
  const cap=renameLimits(mobile);
  function change<K extends keyof RenameOptions>(key:K,value:RenameOptions[K]){
    setOptions(before=>({...before,[key]:value}));
  }
  const preview=attempt(()=>renamePatternFiles(files,options,now));
  const choices=<K extends keyof RenameOptions,>(key:K,label:string,values:readonly (readonly [RenameOptions[K],string])[])=>
    <label>{label}<select disabled={job.busy} value={String(options[key])} onChange={event=>change(key,event.target.value as RenameOptions[K])}>
      {values.map(([value,title])=><option key={String(value)} value={String(value)}>{title}</option>)}
    </select></label>;
  function insert(token:string){
    const field=patternField.current;
    const start=field?.selectionStart??options.pattern.length,end=field?.selectionEnd??start;
    const value="{"+token+"}";
    change("pattern",options.pattern.slice(0,start)+value+options.pattern.slice(end));
    requestAnimationFrame(()=>{field?.focus();field?.setSelectionRange(start+value.length,start+value.length);});
  }
  function removeSource(id:string){
    job.reset();setSources(before=>before.filter(source=>source.id!==id));
  }
  function clear(){
    job.reset();setSources([]);setNow(0);
  }
  return <>
    <Panel>
      <p className="text-sm text-muted-foreground">Up to {cap.count} files · {cap.input/MiB} MiB combined input · {cap.zip/MiB} MiB ZIP. ZIP headers also count toward the output limit.</p>
      <Picker label="Source files" standard accepted={!!files.length} action="Replace files" multiple disabled={job.busy} onFiles={selected=>{
        try{
          checkRenameFiles(selected,mobileLayout());
          if(files.length&&!window.confirm("Replace the current file selection?"))return;
          job.reset();setSources(selected.map(file=>({id:crypto.randomUUID(),file})));setNow(Date.now());
        }catch(error){job.setError((error as Error).message);}
      }}/>
      <div className="actions"><ClearButton description={"Clear selected files and rename results."} type="button" className="border border-control" onClick={clear}>Clear</ClearButton></div>
      {!!files.length&&<p>{files.length} files · {(files.reduce((sum,file)=>sum+file.size,0)/MiB).toFixed(2)} MiB combined input</p>}
      <fieldset disabled={job.busy} className="grid gap-4">
        <div className="grid gap-2">
          <label>New name pattern<input ref={patternField} maxLength={240} value={options.pattern} onChange={event=>change("pattern",event.target.value)}/></label>
          <div className="flex flex-wrap gap-2">{renameTokens.map(token=><button type="button" key={token} onClick={()=>insert(token)}>{"{"+token+"}"}</button>)}</div>
          <div className="flex flex-wrap items-center gap-2 text-sm"><span>Try</span>{Object.entries(renamePatterns).map(([label,pattern])=>
            <button type="button" key={label} onClick={()=>change("pattern",pattern)}>{label}</button>)}</div>
          <small>Tokens are literal. The original extension is appended unless the pattern includes {"{ext}"} or already ends in that extension.</small>
        </div>
        <div className="grid items-start gap-5 border-t pt-3 @2xl:grid-cols-2">
          <div className="grid gap-3">
            <h2 className="font-semibold">Find &amp; replace</h2>
            <label>Find text<input maxLength={240} value={options.find} onChange={event=>change("find",event.target.value)}/></label>
            <label>Replacement<input maxLength={240} value={options.replacement} onChange={event=>change("replacement",event.target.value)}/></label>
            <label className="check"><input type="checkbox" checked={options.matchCase} onChange={event=>change("matchCase",event.target.checked)}/> Match case</label>
            <Segmented label="Case" options={["keep","lower","upper","capitalize"]} labels={{keep:"Keep as is",lower:"Lowercase",upper:"Uppercase",capitalize:"Capitalize words"}}
              value={options.casing} onChange={value=>change("casing",value)}/>
            <Segmented label="Spaces" options={["keep","hyphen","underscore","remove"]} labels={{keep:"Keep",hyphen:"Hyphens",underscore:"Underscores",remove:"Remove"}}
              value={options.spaces} onChange={value=>change("spaces",value)}/>
            <small>Replacement, case and space settings apply to {"{name}"} before token expansion. {"{original}"} stays unchanged.</small>
          </div>
          <div className="grid gap-3">
            <h2 className="font-semibold">Numbering</h2>
            <div className="grid gap-2 sm:grid-cols-3">{(["start","step","digits"] as const).map(key=><label key={key}>
              {key==="start"?"Starting number":key==="step"?"Step":"Digits"}
              <input type="number" min={key==="digits"?1:0} value={options[key]} onChange={event=>change(key,event.target.value)}/>
            </label>)}</div>
            <div className="flex flex-wrap items-end gap-3">
              <Segmented label="Order" options={["input","name","date","size"]} labels={{input:"Selection",name:"Name",date:"Date",size:"Size"}}
                value={options.order} onChange={value=>change("order",value)}/>
              <label className="check"><input type="checkbox" checked={options.reverse} onChange={event=>change("reverse",event.target.checked)}/> Reverse order</label>
            </div>
            {choices("dateFormat","Date format",[["iso","YYYY-MM-DD"],["compact","YYYYMMDD"],["us","MM-DD-YYYY"]])}
            {choices("extension","Extension",[["keep","Preserve original"],["lower","Lowercase"],["upper","Uppercase"]])}
            <label className="check"><input type="checkbox" checked={options.suffix} onChange={event=>change("suffix",event.target.checked)}/> Add (2), (3)… when names clash</label>
          </div>
        </div>
      </fieldset>
      {preview.error&&<p role="alert" className="text-error">{preview.error}</p>}
    </Panel>
    {!!files.length&&preview.value?.length&&<Panel><h2 className="text-lg font-semibold">Filename preview</h2>
      <ol className="grid gap-2 break-all">{preview.value.map(item=><li key={sources[item.sourceIndex].id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b pb-2">
        <span>{item.sequence}</span><div className="grid gap-1 sm:grid-cols-2"><span>{item.file.name}</span><strong>{item.name}</strong></div>
        <button type="button" aria-label={"Remove "+item.file.name+" from batch"} onClick={()=>removeSource(sources[item.sourceIndex].id)}><X size={16} aria-hidden/></button>
        {!!item.warnings.length&&<small className="col-span-full">{item.warnings.join(" · ")}</small>}
      </li>)}</ol>
      <p className="text-sm text-muted-foreground">Downloads retain the original file bytes. Changing an extension’s case does not convert the file.</p>
    </Panel>}
    {!!files.length&&preview.error&&<Panel><h2 className="text-lg font-semibold">Selected files</h2>
      {sources.map(source=><div key={source.id} className="flex items-center justify-between gap-2 break-all">
        <span>{source.file.name}</span><button type="button" aria-label={"Remove "+source.file.name+" from batch"} onClick={()=>removeSource(source.id)}><X size={16} aria-hidden/></button>
      </div>)}
    </Panel>}
    <Downloads entries={preview.value??[]} limit={cap.zip} job={job} zipOnly/>
    <JobStatus job={job}/>
  </>;
}
