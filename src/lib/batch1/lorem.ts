export type Mode="Paragraphs"|"Sentences"|"Words";
export const limits:Record<Mode,number>={Paragraphs:50,Sentences:200,Words:2000};
const words="lorem ipsum dolor sit amet consectetur adipiscing elit sed eiusmod tempor incididunt labore magna aliqua enim minim veniam quis nostrud exercitation ullamco laboris nisi aliquip commodo consequat duis aute irure reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat proident sunt culpa officia deserunt mollit anim laborum".split(" ");
export function generateLorem(mode:Mode,count:number,opening:boolean,seed:number,html=false){
  if(!Number.isInteger(count)||count<1||count>limits[mode])return "";
  let state=seed>>>0;
  function next(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;}
  function phrase(n:number){return Array.from({length:n},()=>words[Math.floor(next()*words.length)]).join(" ");}
  const parts:string[]=[];
  for(let i=0;i<count;i++){
    if(mode==="Words")parts.push(words[Math.floor(next()*words.length)]);
    else {
      const sentences=mode==="Paragraphs"?3+Math.floor(next()*3):1;
      const lines=Array.from({length:sentences},(_,j)=>{
        const s=opening&&i===0&&j===0?"lorem ipsum dolor sit amet "+phrase(5):phrase(7+Math.floor(next()*9));
        return s[0].toUpperCase()+s.slice(1)+".";
      });
      parts.push(lines.join(" "));
    }
  }
  if(mode==="Words"&&opening){const start=["Lorem","ipsum"];for(let i=0;i<Math.min(2,count);i++)parts[i]=start[i];}
  if(mode==="Paragraphs"&&html)return parts.map(p=>"<p>"+p+"</p>").join("\n");
  return parts.join(mode==="Paragraphs"?"\n\n":" ");
}
