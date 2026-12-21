"use client";
import { useState } from "react";
import { TextWorkspace } from "@/components/text-workspace";
import { Panel, Copy } from "@/components/workbench";
import { useToolReset } from "@/components/batch4/use-tool-reset";
const sections=[
  {name:"Shift Details",fields:[["Date","Select date"],["Shift Timing","e.g. 8 AM – 5 PM"],["Shift Type","e.g. Morning Shift"],["Location / Site","e.g. Main Office"],["Prepared By","Your name"],["Department","e.g. Customer Support"],["Manager Email","manager@example.com"]]},
  {name:"Handover Information",fields:[["Completed Tasks","Tasks completed during the shift"],["Pending Tasks","Open tickets and unresolved items"],["Issues / Observations","Incidents, delays or operational observations"],["Urgent Follow-up","Items requiring immediate attention"],["Responsible Person","Person or team handling follow-up"],["Next Shift Instructions","Actions for the incoming shift"],["Remarks","Additional notes"]]}
];
export function handoffText(values:Record<string,string>){
  return sections.map(s=>{
    const lines=s.fields.filter(([name])=>values[name]?.trim()).map(([name])=>name+": "+values[name].trim());
    return lines.length?s.name+"\n"+lines.join("\n"):"";
  }).filter(Boolean).join("\n\n");
}
export default function Handoff(){
  const [values,setValues]=useState<Record<string,string>>({});
  useToolReset("shift-handoff-generator",()=>setValues({}));
  const output=handoffText(values);
  return <TextWorkspace id="shift-handoff-generator"><div className="grid items-start gap-4 md:grid-cols-2">
    <Panel><h2>Form</h2>{sections.map((s,i)=><fieldset key={s.name} className="grid gap-3"><legend className="font-semibold">{s.name}</legend>
      {s.fields.map(([name,hint])=><label key={name}>{name}{i===1?<textarea rows={3} placeholder={hint} value={values[name]??""} onChange={e=>setValues({...values,[name]:e.target.value})}/>:
        <input type={name==="Date"?"date":name==="Manager Email"?"email":"text"} placeholder={hint} value={values[name]??""} onChange={e=>setValues({...values,[name]:e.target.value})}/>}</label>)}</fieldset>)}</Panel>
    <Panel><div className="flex items-center justify-between"><h2>Live Preview</h2><Copy value={output}/></div>
      <div className="whitespace-pre-wrap break-words">{output||"Enter shift details or handover information to preview your note."}</div></Panel>
  </div></TextWorkspace>;
}
