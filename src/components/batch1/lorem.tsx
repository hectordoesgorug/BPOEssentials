"use client";
import { useState } from "react";
import { TextWorkspace } from "@/components/text-workspace";
import { Panel, Copy } from "@/components/workbench";
import { Segmented } from "@/components/segmented";
import { useToolReset } from "@/components/batch4/use-tool-reset";
import { generateLorem, limits, type Mode } from "@/lib/batch1/lorem";
export default function Lorem(){
  const [mode,setMode]=useState<Mode>("Paragraphs"),[count,setCount]=useState("3"),[opening,setOpening]=useState(true),[html,setHtml]=useState(false),[seed,setSeed]=useState(42);
  useToolReset("lorem-ipsum-generator",()=>{setMode("Paragraphs");setCount("3");setOpening(true);setHtml(false);setSeed(42);});
  const n=Number(count), valid=/^\d+$/.test(count)&&n>=1&&n<=limits[mode];
  const result=valid?generateLorem(mode,n,opening,seed,html):"";
  return <TextWorkspace id="lorem-ipsum-generator"><Panel>
    <div className="flex flex-wrap items-end gap-4"><Segmented label="Generate" options={["Paragraphs","Sentences","Words"]} value={mode} onChange={v=>setMode(v as Mode)}/>
      <label>Count<input type="number" min="1" max={limits[mode]} value={count} onChange={e=>setCount(e.target.value)}/></label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={opening} onChange={e=>setOpening(e.target.checked)}/> Start with “Lorem ipsum...”</label>
      <label className="flex items-center gap-2"><input type="checkbox" disabled={mode!=="Paragraphs"} checked={mode==="Paragraphs"&&html} onChange={e=>setHtml(e.target.checked)}/> Wrap in &lt;p&gt; tags</label>
    </div>
    {!valid&&<p role="alert">Enter a whole count from 1 to {limits[mode]}.</p>}
    <div className="actions"><button onClick={()=>setSeed(s=>(s+1)>>>0)}>Shuffle</button><Copy value={result}/></div>
  </Panel><Panel><h2>Output</h2><pre className="whitespace-pre-wrap break-words">{result}</pre></Panel></TextWorkspace>;
}
