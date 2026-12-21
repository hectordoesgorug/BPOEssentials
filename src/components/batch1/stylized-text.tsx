"use client";
import { useState } from "react";
import { TextWorkspace } from "@/components/text-workspace";
import { Panel, Copy } from "@/components/workbench";
import { useToolReset } from "@/components/batch4/use-tool-reset";
import { styles, stylize, type Style } from "@/lib/batch1/stylize";
import { SourceArea, SourceControls } from "./source";
export default function StylizedText(){
  const [text,setText]=useState(""), [style,setStyle]=useState<Style|"">("");
  useToolReset("stylized-text",()=>{setText("");setStyle("");});
  const result=style?stylize(text,style):"";
  return <TextWorkspace id="stylized-text"><div className="grid items-start gap-4 md:grid-cols-2 md:items-stretch">
    <Panel className="md:row-span-3 md:grid-rows-subgrid"><div className="flex flex-wrap items-center justify-between gap-2"><h2>Text</h2><SourceControls onChange={setText} clear={()=>setText("")}/></div>
      <SourceArea value={text} onChange={setText}/></Panel>
    <Panel className="md:row-span-3 md:grid-rows-subgrid"><div className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2"><h2>Result</h2>
      <select className="min-w-0 flex-[1_1_10rem]" aria-label="Text style" value={style} onChange={e=>setStyle(e.target.value as Style|"")}><option value="">Select your text style</option>{styles.map(s=><option key={s} value={s} aria-label={s}>{stylize(s,s)}</option>)}</select></div><Copy value={result}/></div>
      <textarea aria-label="Styled result" className="text-editor batch1-editor" readOnly value={result}/>
      <small>Unicode styles may have limited font, application and assistive-technology compatibility.</small></Panel>
  </div></TextWorkspace>;
}
