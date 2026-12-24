"use client";
import { Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { TextWorkspace } from "@/components/text-workspace";
import { ClearButton } from "../clear-button";
import { Panel } from "@/components/workbench";
import { SegmentedTabs } from "@/components/segmented";
import { useToolReset } from "@/components/batch4/use-tool-reset";
const sections=[
  {name:"Shift Details",fields:[["Date","Select date"],["Shift Timing","e.g. 8 AM – 5 PM"],["Shift Type","e.g. Morning Shift"],["Location / Site","e.g. Main Office"],["Prepared By","Your name"],["Department","e.g. Customer Support"],["Manager Email","manager@example.com"]]},
  {name:"Handover Information",fields:[["Completed Tasks","Tasks completed during the shift"],["Pending Tasks","Open tickets and unresolved items"],["Issues / Observations","Incidents, delays or operational observations"],["Urgent Follow-up","Items requiring immediate attention"],["Responsible Person","Person or team handling follow-up"],["Next Shift Instructions","Actions for the incoming shift"],["Remarks","Additional notes"]]}
];
const pages=["Shift Details","Handover Information"] as const;
function populated(values:Record<string,string>){
  return sections.map(s=>({...s,fields:s.fields.filter(([name])=>values[name]?.trim())})).filter(s=>s.fields.length);
}
export function handoffText(values:Record<string,string>){
  return populated(values).map(s=>s.name+"\n"+s.fields.map(([name])=>name+": "+values[name].trim()).join("\n")).join("\n\n");
}
export function handoffEmail(values:Record<string,string>){
  const parts=populated(values).map(s=>s.name+"\n"+s.fields.map(([name])=>name+": "+values[name].trim()).join(s.name==="Shift Details"?"\n":"\n\n"));
  return ["Dear "+(values["Responsible Person"]?.trim()||"team")+",","Please find below the shift handover note.",...parts,
    "Kind regards,"+(values["Prepared By"]?.trim()?"\n"+values["Prepared By"].trim():"")].join("\n\n");
}
function DocumentView({values,print=false}:{values:Record<string,string>;print?:boolean}){
  return <article className="batch1-handoff-document">
    <h2>Shift Handover Note</h2>
    {populated(values).map(s=><section key={s.name}><h3>{s.name}</h3>
      {s.name==="Shift Details"?<dl className={print?"handoff-print-metadata":"batch1-handoff-metadata"}>{s.fields.map(([name])=><div key={name}><dt>{name}</dt><dd>{values[name].trim()}</dd></div>)}</dl>:
        s.fields.map(([name])=><div key={name} className="handoff-detail"><h4>{name}</h4><p>{values[name].trim()}</p></div>)}
    </section>)}
  </article>;
}
export default function Handoff(){
  const [values,setValues]=useState<Record<string,string>>({}),[page,setPage]=useState<typeof pages[number]>(pages[0]);
  const [status,setStatus]=useState(""),[printing,setPrinting]=useState(false);
  const copyRequest = useRef(0);
  function clear() { copyRequest.current++; setValues({}); setStatus(""); setPrinting(false); }
  useToolReset("shift-handoff-generator",()=>{clear();setPage(pages[0]);});
  const output=handoffText(values);
  useEffect(()=>{
    const done=()=>setPrinting(false);
    window.addEventListener("afterprint",done);
    return ()=>window.removeEventListener("afterprint",done);
  },[]);
  async function copy(email:boolean){
    const request=++copyRequest.current;
    try{await navigator.clipboard.writeText(email?handoffEmail(values):output);if(request===copyRequest.current)setStatus(email?"Email format copied.":"Handoff copied.");}
    catch{if(request===copyRequest.current)setStatus("Copy blocked. Check clipboard permissions and try again.");}
  }
  function print(){
    try{flushSync(()=>setPrinting(true));window.print();}
    catch{setStatus("Print unavailable. Try again.");setPrinting(false);}
  }
  const index=pages.indexOf(page);
  return <TextWorkspace id="shift-handoff-generator"><div className="grid items-start gap-4 md:grid-cols-2">
    <Panel><div className="actions justify-between"><h2>Form</h2>
      <ClearButton description="Clear both form tabs, the handoff preview and status. Keep the current tab." onClick={clear}>Clear</ClearButton>
    </div><SegmentedTabs ribbon label="Handoff form" options={pages} value={page} onChange={setPage} id="handoff-tab-" panel="handoff-fields"/>
      <div id="handoff-fields" role="tabpanel" aria-labelledby={"handoff-tab-"+index} className="@container">
        <fieldset className={index===0?"grid gap-3 @[28rem]:grid-cols-2":"grid gap-3"}><legend className="mb-3 font-semibold">{page}</legend>
          {sections[index].fields.map(([name,hint])=><label key={name}>{name}{index===1?<textarea rows={3} placeholder={hint} value={values[name]??""} onChange={e=>setValues(v=>({...v,[name]:e.target.value}))}/>:
            <input type={name==="Date"?"date":name==="Manager Email"?"email":"text"} placeholder={hint} value={values[name]??""} onChange={e=>setValues(v=>({...v,[name]:e.target.value}))}/>}</label>)}
        </fieldset>
      </div>
    </Panel>
    <Panel><div className="flex flex-wrap items-center justify-between gap-2"><h2>Live Preview</h2></div>
      {output?<DocumentView values={values}/>:<p className="text-muted-foreground">Enter shift details or handover information to preview your note.</p>}
      <div className="actions"><button className="copy-action" disabled={!output} onClick={()=>void copy(false)}><Copy size={16} aria-hidden/>Copy</button>
        <button className="copy-action" disabled={!output} onClick={()=>void copy(true)}><Copy size={16} aria-hidden/>Email Format</button><button disabled={!output} onClick={print}>Print</button></div>
      <p role="status">{status}</p>
    </Panel>
  </div>
  {printing&&createPortal(<div className="handoff-print"><DocumentView values={values} print/></div>,document.body)}
  </TextWorkspace>;
}
