"use client";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { List, Plus, Heading3, TextQuote, ListOrdered, ListChecks, Code, FileCode, Minus, Link, Image, Table, Strikethrough, Highlighter, Superscript, Subscript, Smile, Hash, Footprints, BookOpen } from "lucide-react";
import { formatNote, type Format } from "@/lib/note-markdown";
import { inlineMarkdown, parseMarkdown } from "@/lib/batch1/markdown";

function Inline({text}:{text:string}) {
  return <>{inlineMarkdown(text).map((p,i)=>{
    const t=p.text;
    switch(p.kind){
      case "bold":return <strong key={i}>{t}</strong>;
      case "bold-italic":return <strong key={i}><em>{t}</em></strong>;
      case "italic":return <em key={i}>{t}</em>;
      case "underline":return <u key={i}>{t}</u>;
      case "strike":return <del key={i}>{t}</del>;
      case "mark":return <mark key={i}>{t}</mark>;
      case "sup":return <sup key={i}>{t}</sup>;
      case "sub":return <sub key={i}>{t}</sub>;
      case "code":return <code>{t}</code>;
      case "link":return p.url?<a key={i} href={p.url} rel="noreferrer noopener" target="_blank">{t}</a>:<span key={i}>{t}</span>;
      case "image":return <span key={i}>[Image: {t}]</span>;
      case "ref":return <sup key={i}><a href={"#footnote-"+t}>[{t}]</a></sup>;
      default:return <span key={i}>{t}</span>;
    }
  })}</>;
}
export function MarkdownPreview({value}:{value:string}){
  return <div className="markdown-preview min-w-0 break-words">
    {parseMarkdown(value).map((b,i)=>{
      const content=<Inline text={b.text}/>;
      if(b.kind==="heading"){
        const Tag=("h"+b.level) as "h1"|"h2"|"h3"|"h4"|"h5"|"h6";
        return <Tag key={i} id={b.id?"heading-"+b.id:undefined}>{content}</Tag>;
      }
      if(b.kind==="code")return <pre key={i}><code>{b.text}</code></pre>;
      if(b.kind==="rule")return <hr key={i}/>;
      if(b.kind==="quote")return <blockquote key={i}>{content}</blockquote>;
      if(b.kind==="footnote")return <p key={i} id={"footnote-"+b.id}>[{b.id}] {content}</p>;
      if(b.kind==="definition")return <dl key={i}><dt>{content}</dt><dd><Inline text={b.items![0]}/></dd></dl>;
      if(b.kind==="table")return <div key={i} className="overflow-x-auto"><table><thead><tr>{b.rows![0].map((c,j)=><th key={j}><Inline text={c}/></th>)}</tr></thead>
        <tbody>{b.rows!.slice(1).map((r,j)=><tr key={j}>{r.map((c,k)=><td key={k}><Inline text={c}/></td>)}</tr>)}</tbody></table></div>;
      if(b.kind==="list"){
        const Tag=b.ordered?"ol":"ul";
        return <Tag key={i}>{b.items!.map((t,j)=><li key={j}>{b.checked?.[j]!==null&&<span aria-label={b.checked?.[j]?"Checked":"Unchecked"}>{b.checked?.[j]?"☑ ":"☐ "}</span>}<Inline text={t}/></li>)}</Tag>;
      }
      return <p key={i}>{content}</p>;
    })}
  </div>;
}
const extras=[
  ["Heading 3","### Heading",Heading3],["Blockquote","> Quote",TextQuote],["Ordered list","1. Item",ListOrdered],
  ["Task list","- [ ] Item",ListChecks],["Inline code","`Text`",Code],["Code block","```\nCode\n```",FileCode],
  ["Horizontal rule","\n---\n",Minus],["Link","[Text](https://example.com)",Link],["Image","![Alt text](https://example.com/image)",Image],
  ["Table","| Header | Header |\n| --- | --- |\n| Text | Text |",Table],["Strikethrough","~~Text~~",Strikethrough],
  ["Highlight","==Text==",Highlighter],["Superscript","^2^",Superscript],["Subscript","~2~",Subscript],
  ["Emoji","😊",Smile],["Heading ID","### Heading {#custom-id}",Hash],["Footnote","[^1]\n\n[^1]: Footnote",Footprints],
  ["Definition list","Term\n: Definition",BookOpen]
] as const;
export function FormattingBar({apply,insert,compact=false}:{apply:(f:Format)=>void;insert:(text:string)=>void;compact?:boolean}){
  const [open,setOpen]=useState(false);
  const menu=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{if(open)menu.current?.querySelector("button")?.focus();},[open]);
  return <div className={`flex flex-wrap items-center gap-1 ${compact?"batch1-format-compact":""}`} role="toolbar" aria-label="Text formatting">
    {([["h1","H1","Heading 1"],["h2","H2","Heading 2"],["normal","Aa","Normal text"],["bold","B","Bold"],["italic","I","Italic"],["underline","U","Underline"],["bullets",<List size={17} key="list"/>,"Bulleted list"]] as const).map(([f,label,title])=>
      <button key={f} type="button" aria-label={title} title={title} onMouseDown={e=>e.preventDefault()} onClick={()=>apply(f)}>{label}</button>)}
    <div className="relative" ref={menu} onKeyDown={e=>{if(e.key==="Escape"){setOpen(false);menu.current?.querySelector("button")?.focus();}}}>
      <button type="button" aria-label="More formatting" aria-expanded={open} onClick={()=>setOpen(!open)}><Plus size={18}/></button>
      {open&&<div className="absolute z-20 grid max-h-72 w-48 overflow-y-auto rounded-lg border border-control bg-surface p-1 shadow-lg">
        {extras.map(([label,syntax,Icon])=><button key={label} type="button" className="flex items-center gap-2 text-left" onClick={()=>{setOpen(false);insert(syntax);}}><Icon size={16}/>{label}</button>)}
      </div>}
    </div>
  </div>;
}
export function useFormatting(value:string,onChange:(v:string)=>void,input:RefObject<HTMLTextAreaElement|null>){
  function replace(next:string,start:number,end:number){
    const el=input.current;if(!el||next.length>200000)return;
    el.focus();el.setSelectionRange(0,el.value.length);
    // Native insertion keeps the browser's undo history.
    if(!document.execCommand("insertText",false,next))onChange(next);
    requestAnimationFrame(()=>{el.focus();el.setSelectionRange(start,end);});
  }
  function apply(f:Format){
    const el=input.current;if(!el)return;
    const r=formatNote(value,el.selectionStart,el.selectionEnd,f);replace(r.value,r.start,r.end);
  }
  function insert(snippet:string){
    const el=input.current;if(!el)return;
    const a=el.selectionStart,b=el.selectionEnd,selected=value.slice(a,b);
    const text=!selected?snippet:snippet.includes("[^1]")?selected+snippet:
      /Text|Heading|Quote|Item|Code|Term/.test(snippet)?snippet.replace(/Text|Heading|Quote|Item|Code|Term/,()=>selected):selected+"\n"+snippet;
    replace(value.slice(0,a)+text+value.slice(b),a,a+text.length);
  }
  return {apply,insert};
}
