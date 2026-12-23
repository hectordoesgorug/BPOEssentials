"use client";
import { useEffect, useRef, useState } from "react";
import { Check, CircleAlert, Copy as CopyIcon } from "lucide-react";

export function IconCopy({value,label,visibleLabel,onError}:{value:string;label:string;visibleLabel?:string;onError?:(message:string)=>void}){
  const [state,setState]=useState<"idle"|"copied"|"failed">("idle");
  const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const request=useRef(0);
  useEffect(()=>()=>{request.current++;clearTimeout(timer.current);},[]);
  async function copy(){
    const id=++request.current;
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(value);
      if(id!==request.current)return;
      setState("copied");
    } catch {
      if(id!==request.current)return;
      setState("failed");onError?.("Copy blocked. Check clipboard permissions and try again.");
    }
    timer.current=setTimeout(()=>setState("idle"),1800);
  }
  const Icon = state === "copied" ? Check : state === "failed" ? CircleAlert : CopyIcon;
  return <span className="inline-flex max-w-full flex-wrap items-center gap-1">
    <button type="button" className={visibleLabel?"copy-action":"batch1-icon-copy"} aria-label={label} title={label} disabled={!value} onClick={()=>void copy()}>
      <Icon size={visibleLabel ? 16 : 17} aria-hidden />{visibleLabel}
    </button>
    <span className={state === "failed" && !onError ? "text-sm text-error" : "sr-only"} role="status">{state==="copied"?"Copied":state==="failed"?"Copy failed. Check clipboard permissions.":""}</span>
  </span>;
}

export function ModeRibbon<T extends string>({label,options,value,onChange}:{label:string;options:readonly T[];value:T;onChange:(value:T)=>void}){
  return <div className="batch1-ribbon" role="group" aria-label={label}>
    {options.map(option=><button type="button" key={option} aria-pressed={value===option} onClick={()=>onChange(option)}>{option}</button>)}
  </div>;
}
