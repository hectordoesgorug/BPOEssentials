"use client";
import { useEffect, useRef } from "react";

export function useToolReset(id:string,reset:()=>void) {
  const current=useRef(reset);
  useEffect(()=>{current.current=reset;});
  useEffect(()=>{
    const listener=(event:Event)=>{if((event as CustomEvent<string>).detail===id)current.current();};
    window.addEventListener("bpo-tool-reset",listener);
    return ()=>window.removeEventListener("bpo-tool-reset",listener);
  },[id]);
}
