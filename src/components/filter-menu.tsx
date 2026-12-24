"use client";
import { useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";

export function FilterMenu({label,icon:Icon,options,value,onChange,allowAll=true}:{allowAll?:boolean;label:string;icon:LucideIcon;options:readonly string[];value:string;onChange:(v:string)=>void}) {
  const [open,setOpen]=useState(false);
  const trigger=useRef<HTMLButtonElement>(null), menu=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(open){const items=menu.current?.querySelectorAll<HTMLButtonElement>("button");(menu.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')??items?.[0])?.focus();}},[open]);
  return <div className="relative" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}}
    onKeyDown={e=>{
      if(e.key==="Escape"&&open){e.preventDefault();setOpen(false);trigger.current?.focus();return;}
      if(!open||!["ArrowDown","ArrowUp","Home","End"].includes(e.key))return;
      e.preventDefault();const items=Array.from(menu.current?.querySelectorAll("button")??[]);
      const i=items.indexOf(document.activeElement as HTMLButtonElement);
      items[e.key==="Home"?0:e.key==="End"?items.length-1:(i+(e.key==="ArrowDown"?1:-1)+items.length)%items.length]?.focus();
    }}>
    <button ref={trigger} type="button" title={label} aria-label={label+(value?": "+value:"")} aria-haspopup="menu" aria-expanded={open}
      className={"inline-flex min-h-11 items-center gap-2 "+(value?"border-accent bg-selected font-semibold":"")}
      onClick={()=>setOpen(!open)}><Icon size={18} aria-hidden/>{label}{value&&<span className="text-xs">· {value}</span>}</button>
    {open&&<div ref={menu} role="menu" aria-label={label} className="batch1-download-menu z-20 max-w-[min(20rem,80vw)]">
      {(allowAll ? ["",...options] : options).map(option=><button type="button" role="menuitemradio" aria-checked={value===option} key={option}
        onClick={()=>{onChange(option);setOpen(false);trigger.current?.focus();}}>{option||"All"}</button>)}
    </div>}
  </div>;
}
