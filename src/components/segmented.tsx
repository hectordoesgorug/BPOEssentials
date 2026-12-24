"use client";

import { useId } from "react";

export const segmentGroup = "inline-flex max-w-full flex-wrap items-center gap-0.5 rounded-[1.5rem] border border-control bg-background p-1";
export const segmentBase = "inline-flex min-h-9 min-w-0 cursor-pointer items-center justify-center rounded-full border-0 px-3 py-1 text-center text-sm";
export const segmentSelected = "bg-accent text-surface font-semibold";
export const segmentIdle = "bg-transparent text-muted-foreground hover:bg-hover";

export function Segmented<T extends string>({label,options,value,onChange,disabled=false,labels,separate=false}:{
  label:string;options:readonly T[];value:T;onChange:(value:T)=>void;disabled?:boolean;labels?:Partial<Record<T,string>>;separate?:boolean;
}){
  const id=useId();
  return <fieldset disabled={disabled} className="min-w-0"><legend className="mb-1 text-sm font-medium">{label}</legend>
    <div className={separate?"flex flex-wrap gap-2":segmentGroup}>{options.map(option=><label key={option} className="relative">
      <input type="radio" name={id} value={option} checked={value===option} onChange={()=>onChange(option)}
        className="peer absolute inset-0 z-10 h-full min-h-0 w-full cursor-pointer opacity-0"/>
      <span className={`${separate?"inline-flex min-h-10 items-center rounded-lg border border-control px-3 py-2 text-sm":segmentBase} ${value===option?segmentSelected:segmentIdle} peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent`}>{labels?.[option]??option}</span>
    </label>)}</div>
  </fieldset>;
}

export function SegmentedTabs<T extends string>({label,options,value,onChange,id,panel,ribbon=false}:{
  label:string;options:readonly T[];value:T;onChange:(value:T)=>void;id:string;panel:string;ribbon?:boolean;
}){
  return <div role="tablist" aria-label={label} className={ribbon?"batch1-ribbon":segmentGroup}>
    {options.map((option,i)=><button key={option} type="button" role="tab" id={id+i}
      aria-selected={value===option} aria-controls={panel} tabIndex={value===option?0:-1}
      className={ribbon?"":`${segmentBase} ${value===option?segmentSelected:segmentIdle}`}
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
