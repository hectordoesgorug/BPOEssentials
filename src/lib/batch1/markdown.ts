export type Block={kind:"heading"|"paragraph"|"code"|"quote"|"list"|"table"|"rule"|"definition"|"footnote"; text:string; level?:number; id?:string; items?:string[]; checked?:(boolean|null)[]; ordered?:boolean; rows?:string[][]};
export function safeUrl(raw:string){
  try {const u=new URL(raw);return ["https:","http:","mailto:"].includes(u.protocol)&&!raw.includes("\\")&&Array.from(raw).every(c=>c.charCodeAt(0)>32)?raw:undefined;}catch{return undefined;}
}
export function parseMarkdown(source:string):Block[]{
  const lines=source.slice(0,200000).replace(/\r\n?/g,"\n").split("\n"), out:Block[]=[];
  const cells=(s:string)=>s.trim().replace(/^\||\|$/g,"").split("|").map(x=>x.trim());
  const divider=(s:string)=>s.includes("|")&&cells(s).every(x=>/^:?-{3,}:?$/.test(x));
  const special=(s:string)=>/^(?:#{1,6} |>|[-*+] |\d+\. |```|---+\s*$|\[\^[\w-]+\]:)/.test(s);
  for(let i=0;i<lines.length;){
    const line=lines[i];
    if(!line.trim()){i++;continue;}
    if(/^```/.test(line)){
      const content:string[]=[];i++;
      while(i<lines.length&&!/^```\s*$/.test(lines[i]))content.push(lines[i++]);
      if(i<lines.length)i++;
      out.push({kind:"code",text:content.join("\n")});continue;
    }
    const heading=/^(#{1,6}) (.*?)(?:\s+\{#([a-zA-Z][\w-]*)\})?$/.exec(line);
    if(heading){out.push({kind:"heading",level:heading[1].length,text:heading[2],id:heading[3]});i++;continue;}
    if(/^---+\s*$/.test(line)){out.push({kind:"rule",text:""});i++;continue;}
    const foot=/^\[\^([\w-]+)\]:\s*(.*)$/.exec(line);
    if(foot){out.push({kind:"footnote",id:foot[1],text:foot[2]});i++;continue;}
    if(line.includes("|")&&i+1<lines.length&&divider(lines[i+1])){
      const rows=[cells(line)];i+=2;
      while(i<lines.length&&lines[i].includes("|")&&lines[i].trim())rows.push(cells(lines[i++]));
      out.push({kind:"table",text:"",rows});continue;
    }
    if(i+1<lines.length&&/^: /.test(lines[i+1])){
      out.push({kind:"definition",text:line,items:[lines[i+1].slice(2)]});i+=2;continue;
    }
    if(/^> ?/.test(line)){
      const q:string[]=[];while(i<lines.length&&/^> ?/.test(lines[i]))q.push(lines[i++].replace(/^> ?/,""));
      out.push({kind:"quote",text:q.join("\n")});continue;
    }
    const list=/^([-*+]|\d+\.) (.*)$/.exec(line);
    if(list){
      const ordered=/\d/.test(list[1]), items:string[]=[],checked:(boolean|null)[]=[];
      while(i<lines.length){
        const m=/^([-*+]|\d+\.) (.*)$/.exec(lines[i]);
        if(!m||/\d/.test(m[1])!==ordered)break;
        const task=/^\[([ xX])\] (.*)$/.exec(m[2]);
        items.push(task?task[2]:m[2]);checked.push(task?task[1]!==" ":null);i++;
      }
      out.push({kind:"list",text:"",items,checked,ordered});continue;
    }
    const p=[line];i++;
    while(i<lines.length&&lines[i].trim()&&!special(lines[i])&&!(i+1<lines.length&&(divider(lines[i+1])||/^: /.test(lines[i+1]))))p.push(lines[i++]);
    out.push({kind:"paragraph",text:p.join("\n")});
  }
  return out;
}
export type Inline={kind:string;text:string;url?:string};
const tokens=/\*\*\*[^*\n]+\*\*\*|<u>[^<\n]*<\/u>|(!?\[([^\]\n]*)\]\(([^)\n]*)\))|\[\^([\w-]+)\]|`([^`\n]+)`|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|\+\+([^+\n]+)\+\+|~~([^~\n]+)~~|==([^=\n]+)==|\^([^^\n]+)\^|~([^~\n]+)~|:([a-z_]+):|<\/?u>/g;
const emoji:Record<string,string>={smile:"😄",joy:"😂",heart:"❤️",thumbsup:"👍",tada:"🎉",rocket:"🚀"};
export function inlineMarkdown(text:string):Inline[]{
  const out:Inline[]=[];let pos=0;
  for(const m of text.matchAll(tokens)){
    if(m.index!>pos)out.push({kind:"text",text:text.slice(pos,m.index)});
    let part:Inline;
    if(m[0].startsWith("***"))part={kind:"bold-italic",text:m[0].slice(3,-3)};
    else if(m[0].startsWith("<u>")&&m[0].endsWith("</u>"))part={kind:"underline",text:m[0].slice(3,-4)};
    else if(m[2]!==undefined)part={kind:m[1].startsWith("!")?"image":"link",text:m[2],url:safeUrl(m[3])};
    else if(m[4])part={kind:"ref",text:m[4]};
    else if(m[13])part={kind:"text",text:emoji[m[13]]??m[0]};
    else if(m[0]==="<u>"||m[0]==="</u>")part={kind:"text",text:m[0]};
    else {const index=[5,6,7,8,9,10,11,12].find(i=>m[i]!==undefined)!;part={kind:({5:"code",6:"bold",7:"italic",8:"underline",9:"strike",10:"mark",11:"sup",12:"sub"} as Record<number,string>)[index]??"text",text:m[index]};}
    out.push(part);pos=m.index!+m[0].length;
  }
  if(pos<text.length)out.push({kind:"text",text:text.slice(pos)});
  return out;
}
export function plainMarkdown(source:string){
  const inline=(s:string)=>inlineMarkdown(s).map(p=>p.kind==="ref"?"["+p.text+"]":p.kind==="image"?"[Image: "+p.text+"]":p.text).join("");
  return parseMarkdown(source).map(b=>b.kind==="table"?b.rows!.map(r=>r.map(inline).join("\t")).join("\n"):
    b.kind==="list"?b.items!.map((v,i)=>(b.ordered?i+1+". ":"• ")+inline(v)).join("\n"):
    b.kind==="definition"?inline(b.text)+"\n"+inline(b.items![0]):
    b.kind==="rule"?"":b.kind==="code"?b.text:(b.kind==="footnote"?"["+b.id+"] ":"")+inline(b.text)).join("\n\n");
}
