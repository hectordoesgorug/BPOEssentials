"use client";
import { useState } from "react";
import { TextWorkspace } from "@/components/text-workspace";
import { Panel, Copy } from "@/components/workbench";
import { useToolReset } from "@/components/batch4/use-tool-reset";
import { families, convertUnit, convertBase, formatNumber, unitLabel, type Family } from "@/lib/batch1/units";
type Mode = Family | "Number Base";

export default function UnitConverter() {
  const [family,setFamily]=useState<Mode>("Length");
  const [from,setFrom]=useState("nm"), [to,setTo]=useState("µm"), [input,setInput]=useState("1");
  const [root,setRoot]=useState("16"), [element,setElement]=useState("16"), [base,setBase]=useState(10);
  function change(f:Mode) {
    if(f==="Number Base"){setFamily(f);setInput("1");return;}
    const units=families[f];setFamily(f);setFrom(units[0][0]);setTo(units[1][0]);setInput("1");
  }
  useToolReset("unit-converter",()=>{change("Length");setRoot("16");setElement("16");setBase(10);});
  let results: [string,string][]=[], error="";
  try {
    if(family==="Number Base") results=convertBase(input,base).map(([b,v])=>["Base "+b,v]);
    else if(input.trim()) {
      if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(input.trim())) throw Error("Enter a valid number.");
      results=families[family].map(([unit])=>[unit,formatNumber(convertUnit(family,Number(input),from,unit,Number(root),Number(element)))]);
    }
  } catch(e){error=e instanceof Error?e.message:"Invalid input.";}
  const result=results.find(([u])=>u===to)?.[1]??"";
  return <TextWorkspace id="unit-converter">
    <div className="mb-4 flex flex-wrap gap-1" role="group" aria-label="Conversion mode">
      {([...Object.keys(families),"Number Base"] as Mode[]).map(f=><button key={f} aria-pressed={family===f} onClick={()=>change(f)}>{f}</button>)}
    </div>
    <Panel>
      {family==="Number Base"? <label>Source base<select value={base} onChange={e=>setBase(Number(e.target.value))}>{[2,8,10,16,36].map(b=><option key={b}>{b}</option>)}</select></label>:
      <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <label>From<select value={from} onChange={e=>setFrom(e.target.value)}>{families[family].map(([u])=><option key={u} value={u}>{unitLabel(u)}</option>)}</select></label>
        <button aria-label="Swap units" disabled={!result} onClick={()=>{setFrom(to);setTo(from);setInput(result);}}>⇄</button>
        <label>To<select value={to} onChange={e=>setTo(e.target.value)}>{families[family].map(([u])=><option key={u} value={u}>{unitLabel(u)}</option>)}</select></label>
      </div>}
      <label>Source value<input value={input} maxLength={1024} onChange={e=>setInput(e.target.value)}/></label>
      {family!=="Number Base"&&<div className="flex flex-wrap items-center gap-3"><output>{result||"—"}</output><Copy value={result}/></div>}
      {family==="CSS Units"&&<><label>Root font size (px)<input type="number" min="0.01" value={root} onChange={e=>setRoot(e.target.value)}/></label>
      <label>Element font size (px)<input type="number" min="0.01" value={element} onChange={e=>setElement(e.target.value)}/></label><small>rem and em depend on these font sizes. A CSS inch is 96 px.</small></>}
      {error&&<p role="alert" className="text-error">{error}</p>}
    </Panel>
    <Panel><h2>Results</h2>{results.map(([u,v])=><div key={u} className="flex min-w-0 items-center justify-between gap-3 border-b border-control py-2"><span>{family==="Number Base"?u:unitLabel(u)}</span><span className="break-all">{v}</span><Copy value={v}/></div>)}
    {family==="Time"&&<small>Average year = 365.25 days; average month = one twelfth of that year.</small>}
    {(family==="Data Size"||family==="Data Rate")&&<small>Decimal prefixes use 1,000; binary size prefixes use 1,024. A byte is 8 bits.</small>}</Panel>
  </TextWorkspace>;
}
