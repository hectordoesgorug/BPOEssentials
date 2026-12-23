"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Panel } from "../workbench";
import { usePreferences } from "../preferences";
import { batchSettings, withBatchSettings } from "@/lib/preferences";
import { downloadFile, imageFormats } from "@/lib/batch3/files";
import { invoiceTotals,minorUnits,moneyOrCode,type Currency,type InvoiceAmounts,type InvoiceLine } from "@/lib/batch3/invoice-calculation";
import type { InvoiceDraft } from "@/lib/batch3/invoice-layout";
import type { PdfHandle } from "@/lib/batch3/pdf-client";
import { Picker } from "./shared";
import { HoursImport } from "./hours-import";
import { SegmentedTabs } from "../segmented";
import { useInvoiceDraft } from "./use-invoice-draft";
import { logoLimit, type SavedInvoice } from "@/lib/invoice-draft";
import { PreviewPage, PreviewWindow, usePreviewZoom, type PageSize } from "../preview-toolbar";
import { Download } from "lucide-react";

const blankLine = ():InvoiceLine=>({description:"",quantity:"1",unitPrice:"0"});
const smallPreview={input:0,total:0,pages:100,output:0,pixels:2e6,side:1600};

type DraftFields=Omit<InvoiceDraft,keyof InvoiceAmounts | "paper">;
const emptyFields:DraftFields={issuer:"",client:"",invoiceNumber:"",issueDate:"",dueDate:"",payment:"",note:"",accent:"#12595e"};

export function InvoiceGenerator(){
  const prefs=usePreferences();
  const settings=batchSettings(prefs.state);
  const [fields,setFields]=useState(emptyFields);
  const [issuer,setIssuer]=useState({name:"",company:"",email:"",phone:"",address:""});
  const [client,setClient]=useState({name:"",company:"",email:"",phone:"",address:""});
  const [tab,setTab]=useState<"Details"|"Items"|"Payment & notes">("Details");
  const [paper,setPaper]=useState<"A4"|"Letter">(),[currency,setCurrency]=useState<Currency>();
  const [items,setItems]=useState<InvoiceLine[]>([blankLine()]);
  const [discount,setDiscount]=useState<{kind:"fixed"|"percent";value:string}>({kind:"fixed",value:"0"});
  const [tax,setTax]=useState("0"),[logo,setLogo]=useState<SavedInvoice["logo"]>();
  const logoRequest=useRef(0);
  useEffect(()=>()=>{logoRequest.current++;},[]);
  async function loadLogo(files:File[]){
    const id=++logoRequest.current,file=files[0];
    if(!file)return;
    if(files.length!==1||file.size>logoLimit||!imageFormats.some(type=>type===file.type)){
      setRenderError("Choose a PNG, JPEG or WebP logo up to 5 MiB.");return;
    }
    try{
      const {decode}=await import("@/lib/batch3/images");
      const {bitmap}=await decode(file,{side:4096,pixels:4e6});
      bitmap.close();
      if(id===logoRequest.current){setRenderError("");setLogo({blob:file,name:file.name});}
    }catch(error){
      if(id===logoRequest.current)setRenderError(error instanceof Error?error.message:"Could not read the logo.");
    }
  }
  const [rendered,setRendered]=useState<{file:Blob; pdf:PdfHandle; key:string; logo?:SavedInvoice["logo"]}>();
  const [failure,setFailure]=useState<{key:string;text:string}>();
  const [page,setPage]=useState(1);
  const [renderError,setRenderError]=useState("");
  const contactText=(contact:typeof issuer)=>Object.values(contact).map(value=>value.trim()).filter(Boolean).join("\n");
  const draft:InvoiceDraft={...fields,issuer:contactText(issuer),client:contactText(client),paper:paper??settings.paper,currency:currency??settings.invoiceCurrency,items,discount,tax:tax||"0"};
  const saved = useMemo<SavedInvoice>(() => ({
    fields, issuer, client, paper: paper ?? settings.paper, currency: currency ?? settings.invoiceCurrency,
    items, discount, tax, ...(logo ? { logo } : {}),
  }), [fields, issuer, client, paper, currency, settings.paper, settings.invoiceCurrency, items, discount, tax, logo]);
  function restore(value: SavedInvoice) {
    setFields(value.fields); setIssuer(value.issuer); setClient(value.client);
    setPaper(value.paper); setCurrency(value.currency); setItems(value.items);
    setDiscount(value.discount); setTax(value.tax); setLogo(value.logo);
  }
  const persistence = useInvoiceDraft(saved, restore, prefs.snapshot?.status === "ready");
  const key=JSON.stringify(draft);
  const work=useRef<Promise<void>>(Promise.resolve());
  const canvas=useRef<HTMLCanvasElement>(null);
  const [previewSize,setPreviewSize]=useState<PageSize>({width:612,height:792});
  const previewZoom=usePreviewZoom(previewSize);
  const revision=useRef(0);
  const incomplete=!(fields.invoiceNumber.trim()&&issuer.name.trim()&&client.name.trim()&&fields.issueDate&&fields.dueDate&&items.every(item=>item.description.trim()));
  const required = [
    ...([["invoiceNumber","Invoice number",fields.invoiceNumber],["issueDate","Issue date",fields.issueDate],["dueDate","Due date",fields.dueDate],
      ["issuer-name","Issuer name",issuer.name],["client-name","Bill To contact name",client.name]] as const)
      .filter(([, , value])=>!value.trim()).map(([id,label])=>({id,label,tab:"Details" as const})),
    ...items.flatMap((item,i)=>item.description.trim()?[]:[{id:"item-"+i, label:"Item "+(i+1)+" description",tab:"Items" as const}])
  ];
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
          const [pdfLib,{createInvoice},{openPdf}]=await Promise.all([
            import("pdf-lib"),import("@/lib/batch3/invoice-layout"),import("@/lib/batch3/pdf-client")
          ]);
          controller.signal.throwIfAborted();
          let logoBytes:Uint8Array|undefined;
          if(logo){
            if(logo.blob.size>logoLimit)throw Error("Choose a logo of up to 5 MiB.");
            const {decode,draw,encode,dispose}=await import("@/lib/batch3/images");
            const limits={side:4096,pixels:4e6};
            const {bitmap}=await decode(logo.blob,limits);
            try{
              const image=draw(bitmap,"image/png","#ffffff",limits,{width:256,height:256,mode:"fit",noUpscale:true});
              try{logoBytes=new Uint8Array(await (await encode(image,"image/png",1)).blob.arrayBuffer());}finally{dispose(image);}
            }finally{bitmap.close();}
          }
          const result=await createInvoice(config,{pdfLib,logoBytes});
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
      const base = target.getViewport({scale:1});
      if(ctrl.signal.aborted)return;
      setPreviewSize({width:base.width,height:base.height});
      const scale = Math.min(1.5, Math.sqrt(smallPreview.pixels / (base.width * base.height)), smallPreview.side / Math.max(base.width, base.height));
      await renderPage(target,preview,target.getViewport({scale}),smallPreview,ctrl.signal);
    }).catch(error=>{if(!ctrl.signal.aborted)setRenderError(error instanceof Error?error.message:"Preview failed.");});
    return ()=>{ctrl.abort();preview.width=0;preview.height=0;};
  },[rendered,page,valid]);

  function setLine(index:number,patch:Partial<InvoiceLine>){
    setItems(before=>before.map((item,i)=>i===index?{...item,...patch}:item));
  }
  const tabs = ["Details", "Items", "Payment & notes"] as const;
  function loadSample() {
    const populated = Object.entries(fields).some(([name, value]) => name === "accent" ? value !== emptyFields.accent : !!value) ||
      [...Object.values(issuer), ...Object.values(client)].some(Boolean) || !!logo ||
      items.length !== 1 || items.some(item => item.description || item.quantity !== "1" || item.unitPrice !== "0") ||
      discount.kind !== "fixed" || discount.value !== "0" || tax !== "0" ||
      (paper !== undefined && paper !== settings.paper) || (currency !== undefined && currency !== settings.invoiceCurrency);
    if (populated && !confirm("Replace the current invoice draft, including its logo, with the sample?")) return;
    logoRequest.current++;
    const today = new Date(), date = [today.getFullYear(), String(today.getMonth()+1).padStart(2,"0"), String(today.getDate()).padStart(2,"0")].join("-");
    setFields({ ...emptyFields, invoiceNumber:"INV-001", issueDate:date, dueDate:date, note:"Thank you for your business!" });
    setIssuer({name:"Your Name",company:"Your Company",email:"your@email.com",phone:"800-123-4567",address:"Your Address\nCity, Country\nZip Code"});
    setClient({name:"Client's Name",company:"Client's Company",email:"client@email.com",phone:"800-123-4567",address:"Client's Address\nCity, Country\nZip Code"});
    setItems([{description:"Services Rendered",quantity:"10",unitPrice:"10"},{description:"Items Purchased",quantity:"20",unitPrice:"20"}]);
    setDiscount({kind:"fixed",value:"50.00"}); setTax("12"); setLogo(undefined);
    setCurrency("USD"); setPaper("A4"); setTab("Details");
  }
  if (!prefs.snapshot || (prefs.snapshot.status === "ready" && !persistence.ready && persistence.status === "Loading invoice draft…")) return <p role="status">Loading invoice draft…</p>;
  return <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
    <Panel>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
      <SegmentedTabs ribbon label="Invoice editor" options={tabs} value={tab} onChange={setTab} id="invoice-tab-" panel="invoice-editor"/>
      <button type="button" onClick={loadSample}>Load Sample</button>
      </div>
      <p role="status" className="text-sm text-muted-foreground">{prefs.snapshot.status === "ready" ? persistence.status : "Invoice storage unavailable. Changes may be lost when you leave."}</p>
      <p className="text-sm text-muted-foreground">The draft is saved locally in this browser, is not encrypted by the app, and is excluded from backups. Avoid confidential details on shared devices.</p>
      <div id="invoice-editor" role="tabpanel" aria-labelledby={"invoice-tab-" + tabs.indexOf(tab)} className="grid gap-4">
      {tab === "Details" && <>
        <h2 className="font-semibold">Invoice</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {([["invoiceNumber","Invoice number"],["issueDate","Issue date"],["dueDate","Due date"]] as const).map(([id,label]) =>
            <label key={id}>{label}<input id={id} type={id.endsWith("Date") ? "date" : "text"} maxLength={45} value={fields[id]}
              onChange={e => setFields({...fields,[id]:e.target.value})}/></label>)}
          <label>Currency<select value={draft.currency} onChange={e => {
            const value=e.target.value as Currency; setCurrency(value);
            void prefs.save({action:"settings",change:state=>withBatchSettings(state,{invoiceCurrency:value})});
          }}>{Object.keys(minorUnits).map(code=><option key={code}>{code}</option>)}</select></label>
        </div>
        <div className="@container"><div className="grid gap-3 @[28rem]:grid-cols-2">
          <div className="grid content-start gap-3"><label>Paper<select value={draft.paper} onChange={e => {
            const value=e.target.value as "A4"|"Letter"; setPaper(value);
            void prefs.save({action:"settings",change:state=>withBatchSettings(state,{paper:value})});
          }}><option>A4</option><option value="Letter">US Letter</option></select></label>
          <label>Accent color<input type="color" value={fields.accent} onChange={e => setFields({...fields,accent:e.target.value})}/></label></div>
          <div className="grid min-w-0 content-start gap-2"><span className="text-sm font-semibold">Logo (optional)</span>
          <Picker label="Optional logo" accepted={!!logo} action="Replace logo" accept={imageFormats.join(",")} onFiles={files=>void loadLogo(files)}/></div>
        </div></div>
        {logo && <div className="actions break-all"><span>{logo.name}</span><button onClick={()=>{logoRequest.current++;setLogo(undefined);}}>Remove logo</button></div>}
        {([{title:"Issuer details",value:issuer,set:setIssuer},{title:"Bill to",value:client,set:setClient}]).map(section =>
          <fieldset key={section.title} className="grid gap-3"><legend className="font-semibold">{section.title}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {([["name",section.title === "Bill to" ? "Contact name" : "Name"],["company","Company"],["email","Email"],["phone","Phone"]] as const).map(([id,label]) =>
                <label key={id}>{label}<input id={section.title==="Bill to" ? "client-"+id : "issuer-"+id} maxLength={id === "email" ? 200 : 120} value={section.value[id]}
                  onChange={e => section.set({...section.value,[id]:e.target.value})}/></label>)}
            </div>
            <label>Address<textarea rows={4} maxLength={600} value={section.value.address} onChange={e=>section.set({...section.value,address:e.target.value})}/></label>
          </fieldset>)}
      </>}
      {tab === "Items" && <>
        <h2 className="font-semibold">Line items</h2>
        <HoursImport key={currency??settings.invoiceCurrency} currency={currency??settings.invoiceCurrency} items={items} accept={setItems}/>
        {items.map((item,i)=><fieldset key={i} className="grid min-w-0 gap-2 rounded border p-3 @container">
          <legend>Item {i+1}</legend>
          <div className="grid items-start gap-2 @[30rem]:grid-cols-[2fr_1fr_1fr]">
          <label>Description<textarea style={{minHeight:44}} id={"item-"+i} rows={1} maxLength={2000} value={item.description} onChange={e=>setLine(i,{description:e.target.value})}/></label>
            <label>Qty<input aria-label="Quantity" inputMode="decimal" maxLength={11} value={item.quantity} onChange={e=>setLine(i,{quantity:e.target.value})}/></label>
            <label>Price<input aria-label="Unit price" inputMode="decimal" maxLength={14} value={item.unitPrice} onChange={e=>setLine(i,{unitPrice:e.target.value})}/></label>
          </div>
          <div className="actions">{totals&&<strong>{moneyOrCode(totals.lines[i],totals.minor,totals.currency)}</strong>}
            <button disabled={i===0} onClick={()=>setItems(before=>{const next=[...before];[next[i-1],next[i]]=[next[i],next[i-1]];return next;})}>Move up</button>
            <button disabled={i===items.length-1} onClick={()=>setItems(before=>{const next=[...before];[next[i+1],next[i]]=[next[i],next[i+1]];return next;})}>Move down</button>
            <button disabled={items.length===1} onClick={()=>setItems(before=>before.filter((_,index)=>index!==i))}>Remove</button>
          </div>
        </fieldset>)}
        <button disabled={items.length>=100} onClick={()=>setItems(before=>[...before,blankLine()])}>Add line item</button>
        <h3 className="font-semibold">Adjustments</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Discount type<select value={discount.kind} onChange={e=>setDiscount({...discount,kind:e.target.value as "fixed"|"percent"})}>
            <option value="fixed">Fixed amount</option><option value="percent">Percentage</option></select></label>
          <label>Discount<input inputMode="decimal" maxLength={20} value={discount.value} onChange={e=>setDiscount({...discount,value:e.target.value})}/></label>
          <label>Tax percentage<input inputMode="decimal" maxLength={20} value={tax} onChange={e=>setTax(e.target.value)}/></label>
        </div>
        {calculationError&&<p role="alert">{calculationError}</p>}
        {totals&&<dl className="grid grid-cols-2 gap-2">{(["subtotal","discount","taxable","tax","total"] as const).map(name=>
          <div key={name} className="contents"><dt className="capitalize">{name}</dt><dd className="text-right">{moneyOrCode(totals[name],totals.minor,totals.currency)}</dd></div>)}</dl>}
      </>}
      {tab === "Payment & notes" && <>
        {([["payment","Payment instructions"],["note","Notes"]] as const).map(([id,title])=><label key={id}>{title}
          <textarea rows={3} maxLength={500} value={fields[id]} onChange={e=>setFields({...fields,[id]:e.target.value})}/></label>)}
      </>}
      </div>
    </Panel>
    <Panel><div className="flex min-w-0 items-center justify-between gap-2">
      <h2 className="text-lg font-semibold">Invoice preview</h2>
      {valid&&rendered&&<button type="button" className="primary inline-flex items-center justify-center"
        aria-label="Download invoice" title="Download invoice" disabled={!!renderError}
        onClick={()=>downloadFile({name:"invoice-"+(draft.invoiceNumber.replace(/[^a-z0-9_-]/gi,"-")||"document")+".pdf",file:rendered.file})}>
        <Download size={18} aria-hidden="true"/>
      </button>}
    </div>
      {incomplete&&<div><p>Complete these fields to preview.</p>
        <ul className="grid gap-2">{required.map(field=><li key={field.id}><button onClick={()=>{
          setTab(field.tab);requestAnimationFrame(()=>document.getElementById(field.id)?.focus());
        }}>{field.tab} · {field.label}</button></li>)}</ul></div>}
      {fields.issueDate&&fields.dueDate&&fields.dueDate<fields.issueDate&&<p role="alert">Details · Due date must be on or after the issue date.</p>}
      {calculationError&&<p role="alert">{calculationError} <button onClick={()=>setTab("Items")}>Check items</button></p>}
      {failure?.key===key&&<p className="text-error" role="alert">{failure.text}</p>}
      {renderError&&<p className="text-error" role="alert">{renderError}</p>}
      {!valid&&!incomplete&&!calculationError&&failure?.key!==key&&<p role="status">Preparing preview…</p>}
      {valid&&rendered&&<><div className="actions justify-center">
        <button disabled={page===1} onClick={()=>{setRenderError("");setPage(page-1);}}>Previous page</button>
        <span>Page {page} of {rendered.pdf.pdf.numPages}</span>
        <button disabled={page===rendered.pdf.pdf.numPages} onClick={()=>{setRenderError("");setPage(page+1);}}>Next page</button>
      </div><PreviewWindow controls={previewZoom} label="Invoice preview">
        <PreviewPage size={previewSize} zoom={previewZoom.zoom}><canvas ref={canvas} role="img" aria-label="Invoice page preview" className="block h-full w-full bg-white"/></PreviewPage>
      </PreviewWindow></>}
    </Panel>
  </div>;
}
