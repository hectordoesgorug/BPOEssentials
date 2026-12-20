"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Panel } from "../workbench";
import { downloadFile, storeZip, type OutputFile } from "@/lib/batch3/files";

export function Picker({ label, accept, multiple, onFiles, disabled, children, accepted=false, action, keepOpen=false, standard=false }: {
  label: string; accept?: string; multiple?: boolean; onFiles:(files:File[])=>void; disabled?:boolean; children?:ReactNode;
  accepted?:boolean; action?:string; keepOpen?:boolean; standard?:boolean;
}) {
  const media=standard||!!accept&&/^(?:\.pdf|application\/pdf|image\/)/i.test(accept);
  if(media){
    const compact=accepted&&!keepOpen;
    const input=<input className="sr-only" type="file" aria-label={label} accept={accept} multiple={multiple} disabled={disabled}
      onChange={event=>{const files=Array.from(event.target.files??[]);event.target.value="";if(files.length)onFiles(files);}}/>;
    if(compact)return <div onDragOver={event=>{event.preventDefault();}} onDrop={event=>{event.preventDefault();if(!disabled&&event.dataTransfer.files.length)onFiles(Array.from(event.dataTransfer.files));}}><label className="inline-flex cursor-pointer rounded-lg border border-control px-3 py-2 focus-within:outline-2 focus-within:outline-accent">
      {action??"Replace file"}{input}</label>{children}</div>;
    return <div className="grid gap-2">{children}<div className="grid gap-2 rounded-xl border border-dashed border-muted-foreground/45 bg-surface p-4"
      onDragOver={event=>{event.preventDefault();event.dataTransfer.dropEffect=disabled?"none":"copy";}}
      onDrop={event=>{event.preventDefault();if(!disabled&&event.dataTransfer.files.length)onFiles(Array.from(event.dataTransfer.files));}}>
      <label className="flex cursor-pointer flex-col items-center gap-3 rounded-lg px-3 py-4 text-center focus-within:outline-2 focus-within:outline-accent">
        <span>{multiple?"Drop files here or click to add":"Drop file here or click to add"}</span>
        <span className="rounded-lg border border-control px-3 py-2 font-semibold">{multiple?"Choose Files":"Choose File"}</span>{input}
      </label>
    </div></div>;
  }
  return <div className="rounded-xl border border-dashed border-muted-foreground/45 bg-surface p-4"
    onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = disabled ? "none" : "copy"; }}
    onDrop={event => {
      event.preventDefault();
      if (!disabled) onFiles(Array.from(event.dataTransfer.files));
    }}>
    <label className="grid gap-2 font-semibold">{label}
      <input className="w-full min-w-0" type="file" accept={accept} multiple={multiple} disabled={disabled}
        onChange={event => {
          onFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}/></label>
    <p className="mt-2 text-sm text-muted-foreground">You can also drop {multiple ? "files" : "a file"} here.</p>
  </div>;
}

export function useJob() {
  const active = useRef<AbortController | null>(null);
  const [busy,setBusy] = useState(false);
  const [status,setStatus] = useState("");
  const [error,setError] = useState("");
  useEffect(() => () => {
    const controller = active.current;
    active.current = null;
    controller?.abort();
  },[]);
  async function run<T>(task: (signal:AbortSignal, report:(value:string)=>void)=>Promise<T>, done?: (value:T)=>void) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true); setError(""); setStatus("Processing…");
    try {
      const result = await task(controller.signal,value => { if (!controller.signal.aborted) setStatus(value); });
      if (!controller.signal.aborted) { done?.(result); setStatus("Ready"); }
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(failure instanceof Error ? failure.message : "Processing failed.");
        setStatus("");
      }
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
        if (controller.signal.aborted) setStatus("Cancelled");
      }
    }
  }
  function reset(){
    const controller=active.current;
    active.current=null;controller?.abort();
    setBusy(false);setStatus("");setError("");
  }
  return { busy,status,error,setError,run,reset,cancel:() => {
    if (active.current) { active.current.abort(); setStatus("Cancelling…"); }
    else setStatus("");
  } };
}
export type Job = ReturnType<typeof useJob>;

export function JobStatus({job}: {job: Job}) {
  return <div className="grid gap-2">
    <p role="status" className="text-sm text-muted-foreground">{job.status}</p>
    {job.error && <p role="alert" className="text-error">{job.error}</p>}
    {job.busy && <div className="actions"><button type="button" onClick={job.cancel}>Cancel</button></div>}
  </div>;
}

export function Downloads({entries, limit, job, zipSingle = false, zipOnly = false}: {entries:OutputFile[];limit:number;job:Job;zipSingle?:boolean;zipOnly?:boolean}) {
  if (!entries.length) return null;
  return <Panel><h2 className="text-lg font-semibold">Downloads</h2>
    {(entries.length > 1 || zipSingle || zipOnly) && <div className="actions"><button type="button" disabled={job.busy}
      onClick={() => void job.run((signal,report)=>storeZip(entries,limit,signal,report),file=>downloadFile({name:"exports.zip",file}))}>Download ZIP</button></div>}
    {!zipOnly&&<ul className="grid gap-2">{entries.map((entry,index)=><li key={index} className="flex flex-wrap items-center gap-2 break-all">
      <button type="button" onClick={()=>downloadFile(entry)}>{entry.name}</button>
      <small className="text-muted-foreground">{entry.file.size.toLocaleString()} bytes</small>
    </li>)}</ul>}
  </Panel>;
}
