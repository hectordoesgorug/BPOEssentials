"use client";

import { useEffect, useRef, useState } from "react";
import { Panel } from "../workbench";
import { usePreferences } from "../preferences";
import { batchSettings, withBatchSettings } from "@/lib/preferences";
import { downloadFile, imageFormats } from "@/lib/batch3/files";
import { invoiceTotals,minorUnits,moneyOrCode,type Currency,type InvoiceAmounts,type InvoiceLine } from "@/lib/batch3/invoice-calculation";
import type { InvoiceDraft } from "@/lib/batch3/invoice-layout";
import type { PdfHandle } from "@/lib/batch3/pdf-client";
import { Picker } from "./shared";

const blankLine = ():InvoiceLine=>({description:"",quantity:"1",unitPrice:"0"});
const smallPreview={input:0,total:0,pages:100,output:0,pixels:2e6,side:1600};
let assets:Promise<[Uint8Array,Uint8Array]>|undefined;
async function fetchFont(name:string){
  const res=await fetch("/batch-3-fonts/"+name);
  if(!res.ok)throw Error("The invoice font could not load.");
  return new Uint8Array(await res.arrayBuffer());
}
function fontAssets(){
  assets??=Promise.all([fetchFont("atkinsonhyperlegible.ttf"),fetchFont("atkinsonhyperlegible-bold.ttf")])
    .catch(error=>{assets=undefined;throw error;});
  return assets;
}

type DraftFields=Omit<InvoiceDraft,keyof InvoiceAmounts | "paper">;
const emptyFields:DraftFields={issuer:"",client:"",invoiceNumber:"",issueDate:"",dueDate:"",payment:"",note:"",accent:"#12595e"};

export function InvoiceGenerator(){
  const prefs=usePreferences();
  const settings=batchSettings(prefs.state);
  const [fields,setFields]=useState(emptyFields);
  const [paper,setPaper]=useState<"A4"|"Letter">(),[currency,setCurrency]=useState<Currency>();
  const [items,setItems]=useState<InvoiceLine[]>([blankLine()]);
  const [discount,setDiscount]=useState<{kind:"fixed"|"percent";value:string}>({kind:"fixed",value:"0"});
  const [tax,setTax]=useState("0"),[logo,setLogo]=useState<File>();
  const [rendered,setRendered]=useState<{file:Blob; pdf:PdfHandle; key:string; logo?:File}>();
  const [failure,setFailure]=useState<{key:string;text:string}>();
  const [page,setPage]=useState(1);
  const [renderError,setRenderError]=useState("");
  const draft:InvoiceDraft={...fields,paper:paper??settings.paper,currency:currency??settings.invoiceCurrency,items,discount,tax:tax||"0"};
  const key=JSON.stringify(draft);
  const work=useRef<Promise<void>>(Promise.resolve());
  const canvas=useRef<HTMLCanvasElement>(null);
  const revision=useRef(0);
  const incomplete=!(fields.invoiceNumber.trim()&&fields.issuer.trim()&&fields.client.trim()&&fields.issueDate&&fields.dueDate&&items.every(item=>item.description.trim()));
  let totals:ReturnType<typeof invoiceTotals>|undefined, calculationError="";
  try{totals=invoiceTotals(draft);}
  catch(error){calculationError=error instanceof Error?error.message:"Check line amounts.";}

  useEffect(()=>{
    if(incomplete||calculationError)return;
    const id=++revision.current,controller=new AbortController();
    const timer=window.setTimeout(()=>{
      work.current=work.current.catch(()=>{}).then(async()=>{
        if(controller.signal.aborted)return;
        let opened:PdfHandle|undefined;
        try{
          const config=JSON.parse(key) as InvoiceDraft;
          if(config.dueDate<config.issueDate)throw Error("The due date precedes the issue date.");
          const [pdfLib,fontkit,{createInvoice},[regularBytes,boldBytes],{openPdf}]=await Promise.all([
            import("pdf-lib"),import("@pdf-lib/fontkit"),import("@/lib/batch3/invoice-layout"),fontAssets(),import("@/lib/batch3/pdf-client")
          ]);
          controller.signal.throwIfAborted();
          let logoBytes:Uint8Array|undefined;
          if(logo){
            if(logo.size>5*1024*1024)throw Error("Choose a logo of up to 5 MiB.");
            const {decode,draw,encode,dispose}=await import("@/lib/batch3/images");
            const limits={side:4096,pixels:4e6};
            const {bitmap}=await decode(logo,limits);
            try{
              const image=draw(bitmap,"image/png","#ffffff",limits,{width:256,height:256,mode:"fit",noUpscale:true});
              try{logoBytes=new Uint8Array(await (await encode(image,"image/png",1)).blob.arrayBuffer());}finally{dispose(image);}
            }finally{bitmap.close();}
          }
          const result=await createInvoice(config,{pdfLib,fontkit:fontkit.default,regularBytes,boldBytes,logoBytes});
          controller.signal.throwIfAborted();
          const file=new Blob([new Uint8Array(result.bytes)],{type:"application/pdf"});
          opened=await openPdf(file,controller.signal);
          if(id!==revision.current||controller.signal.aborted){await opened.close();return;}
          setRendered({file,pdf:opened,key,logo});setFailure(undefined);setPage(1);setRenderError("");
        } catch(error) {
          if(opened)await opened.close();
          if(!controller.signal.aborted)setFailure({key,text:error instanceof Error?error.message:"Invoice export failed."});
        }
      });
    },350);
    return ()=>{window.clearTimeout(timer);controller.abort();};
  },[key,logo,incomplete,calculationError]);
  useEffect(()=>()=>{if(rendered)void rendered.pdf.close();},[rendered]);
  const valid=rendered?.key===key && rendered.logo===logo;
  useEffect(()=>{
    const preview=canvas.current;
    if(!valid||!preview||!rendered)return;
    const ctrl=new AbortController();
    void import("@/lib/batch3/pdf-client").then(async({renderPage})=>{
      const target=await rendered.pdf.pdf.getPage(page);
      await renderPage(target,preview,target.getViewport({scale:.78}),smallPreview,ctrl.signal);
    }).catch(error=>{if(!ctrl.signal.aborted)setRenderError(error instanceof Error?error.message:"Preview failed.");});
    return ()=>{ctrl.abort();preview.width=0;preview.height=0;};
  },[rendered,page,valid]);

  function setLine(index:number,patch:Partial<InvoiceLine>){
    setItems(before=>before.map((item,i)=>i===index?{...item,...patch}:item));
  }
  return <>
    <Panel><h2 className="text-lg font-semibold">Invoice details</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {([["invoiceNumber","Invoice number"],["issuer","Issuer details"],["client","Client details"],
          ["issueDate","Issue date"],["dueDate","Due date"]] as const).map(([id,label])=><label key={id} className="grid gap-1">{label}
            {id==="issuer"||id==="client"?<textarea rows={2} maxLength={600} value={fields[id]} onChange={event=>setFields({...fields,[id]:event.target.value})}/>:
              <input type={id.endsWith("Date")?"date":"text"} maxLength={45} value={fields[id]} onChange={event=>setFields({...fields,[id]:event.target.value})}/>}
          </label>)}
        <label>Currency <select value={draft.currency} onChange={event=>{
          const value=event.target.value as Currency;setCurrency(value);
          void prefs.save({action:"settings",change:state=>withBatchSettings(state,{invoiceCurrency:value})});
        }}>{Object.keys(minorUnits).map(code=><option key={code}>{code}</option>)}</select></label>
        <label>Paper <select value={draft.paper} onChange={event=>{
          const value=event.target.value as "A4"|"Letter";setPaper(value);
          void prefs.save({action:"settings",change:state=>withBatchSettings(state,{paper:value})});
        }}><option>A4</option><option value="Letter">US Letter</option></select></label>
        <label>Accent color <input type="color" value={fields.accent} onChange={event=>setFields({...fields,accent:event.target.value})}/></label>
      </div>
      <Picker label="Optional logo" accept={imageFormats.join(",")} onFiles={files=>setLogo(files[0])}/>
      {logo&&<div className="actions break-all"><span>{logo.name}</span><button onClick={()=>setLogo(undefined)}>Remove logo</button></div>}
    </Panel>
    <Panel><h2 className="text-lg font-semibold">Line items</h2>
      {items.map((item,i)=><fieldset key={i} className="grid gap-2 rounded border p-3 sm:grid-cols-3">
        <legend>Item {i+1}</legend>
        <label className="grid gap-1">Description <textarea rows={2} maxLength={2000} value={item.description} onChange={event=>setLine(i,{description:event.target.value})}/></label>
        <label className="grid gap-1">Quantity <input inputMode="decimal" maxLength={11} value={item.quantity} onChange={event=>setLine(i,{quantity:event.target.value})}/></label>
        <label className="grid gap-1">Unit price <input inputMode="decimal" maxLength={14} value={item.unitPrice} onChange={event=>setLine(i,{unitPrice:event.target.value})}/></label>
        <div className="actions sm:col-span-3">{totals&&<span>{moneyOrCode(totals.lines[i],totals.minor,totals.currency)}</span>}
          <button type="button" disabled={items.length===1} aria-label={"Remove item "+(i+1)} onClick={()=>setItems(before=>before.filter((_,index)=>index!==i))}>Remove</button></div>
      </fieldset>)}
      <div className="actions"><button type="button" disabled={items.length>=100} onClick={()=>setItems(before=>[...before,blankLine()])}>Add line item</button></div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label>Discount type <select value={discount.kind} onChange={event=>setDiscount({...discount,kind:event.target.value as "fixed"|"percent"})}>
          <option value="fixed">Fixed amount</option><option value="percent">Percentage</option></select></label>
        <label>Discount <input inputMode="decimal" value={discount.value} onChange={event=>setDiscount({...discount,value:event.target.value})}/></label>
        <label>Tax percentage <input inputMode="decimal" value={tax} onChange={event=>setTax(event.target.value)}/></label>
      </div>
      {calculationError&&<p role="alert" className="text-error">{calculationError}</p>}
      {totals&&<dl className="grid grid-cols-2 gap-2">
        {(["subtotal","discount","taxable","tax","total"] as const).map(name=><div key={name} className="contents"><dt className="capitalize">{name}</dt>
          <dd className="text-right">{moneyOrCode(totals[name],totals.minor,totals.currency)}</dd></div>)}</dl>}
      {([["payment","Payment instructions"],["note","Notes"]] as const).map(([id,title])=><label key={id} className="grid gap-1">{title}
        <textarea rows={2} maxLength={500} value={fields[id]} onChange={event=>setFields({...fields,[id]:event.target.value})}/></label>)}
    </Panel>
    <Panel><h2 className="text-lg font-semibold">Invoice preview</h2>
      {incomplete&&<p>Enter issuer, client, invoice number, dates and line descriptions to display the preview.</p>}
      {failure?.key===key&&<p className="text-error" role="alert">{failure.text}</p>}
      {renderError&&<p className="text-error" role="alert">{renderError}</p>}
      {!valid&&!incomplete&&!calculationError&&failure?.key!==key&&<p role="status">Preparing preview…</p>}
      {valid&&rendered&&<><div className="actions">
        <button type="button" disabled={page===1} onClick={()=>{setRenderError("");setPage(page-1);}}>Previous page</button>
        <span>Page {page} of {rendered.pdf.pdf.numPages}</span>
        <button type="button" disabled={page===rendered.pdf.pdf.numPages} onClick={()=>{setRenderError("");setPage(page+1);}}>Next page</button>
        <button type="button" className="primary" disabled={!!renderError} onClick={()=>
          downloadFile({name:"invoice-"+(draft.invoiceNumber.replace(/[^a-z0-9_-]/gi,"-")||"document")+".pdf",file:rendered.file})}>Download invoice</button>
      </div><canvas ref={canvas} role="img" aria-label="Invoice page preview" className="max-w-full rounded border bg-white"/></>}
    </Panel>
  </>;
}
