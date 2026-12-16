"use client";

import { useId } from "react";

const base="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-full border px-3 py-1 text-sm";
const selected="border-accent bg-selected font-semibold text-accent";
const idle="border-control bg-surface text-muted-foreground hover:bg-hover";

export function Segmented<T extends string>({label,options,value,onChange,disabled=false,labels}:{
  label:string;options:readonly T[];value:T;onChange:(value:T)=>void;disabled?:boolean;labels?:Partial<Record<T,string>>;
}){
  const id=useId();
  return <fieldset disabled={disabled} className="min-w-0"><legend className="mb-1 text-sm font-medium">{label}</legend>
    <div className="flex flex-wrap gap-1">{options.map(option=><label key={option} className="relative">
      <input type="radio" name={id} value={option} checked={value===option} onChange={()=>onChange(option)}
        className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"/>
        <span className={`${base} ${value===option?selected:idle} peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent`}>{labels?.[option]??option}</span>
    </label>)}</div>
  </fieldset>;
}

export function SegmentedTabs<T extends string>({label,options,value,onChange,id,panel}:{
  label:string;options:readonly T[];value:T;onChange:(value:T)=>void;id:string;panel:string;
}){
  return <div role="tablist" aria-label={label} className="flex flex-wrap gap-1">
    {options.map((option,i)=><button key={option} type="button" role="tab" id={id+i}
      aria-selected={value===option} aria-controls={panel} tabIndex={value===option?0:-1}
      className={`${base} ${value===option?selected:idle}`}
      onClick={()=>onChange(option)} onKeyDown={event=>{
        let next:number;
        if(event.key==="ArrowRight")next=(i+1)%options.length;
        else if(event.key==="ArrowLeft")next=(i+options.length-1)%options.length;
        else if(event.key==="Home")next=0;
        else if(event.key==="End")next=options.length-1;
        else return;
        event.preventDefault();onChange(options[next]);document.getElementById(id+next)?.focus();
      }}>{option}</button>)}
  </div>;
}
