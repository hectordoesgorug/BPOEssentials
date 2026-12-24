export type Color={h:number;s:number;l:number;a:number};
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
export const hue=(v:number)=>((v%360)+360)%360;
export function rgb(c:Color):[number,number,number] {
  const h=hue(c.h)/60,s=clamp(c.s,0,100)/100,l=clamp(c.l,0,100)/100;
  const chroma=(1-Math.abs(2*l-1))*s,x=chroma*(1-Math.abs(h%2-1)),m=l-chroma/2;
  const v=h<1?[chroma,x,0]:h<2?[x,chroma,0]:h<3?[0,chroma,x]:h<4?[0,x,chroma]:h<5?[x,0,chroma]:[chroma,0,x];
  return v.map(n=>Math.round((n+m)*255)) as [number,number,number];
}
export function hex(c:Color,alpha=false){return "#"+[...rgb(c),...(alpha?[Math.round(c.a*255)]:[])].map(n=>n.toString(16).padStart(2,"0")).join("");}
export function fromHex(value:string):Color|undefined {
  const m=/^#?([\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.exec(value.trim());
  if(!m)return;
  const str=m[1].length<=4?Array.from(m[1],v=>v+v).join(""):m[1];
  const [r,g,b]=[0,2,4].map(i=>parseInt(str.slice(i,i+2),16)/255);
  const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
  const h=!d?0:max===r?60*((g-b)/d%6):max===g?60*((b-r)/d+2):60*((r-g)/d+4);
  return {h:hue(h),s:d?100*d/(1-Math.abs(2*l-1)):0,l:l*100,a:str.length===8?parseInt(str.slice(6),16)/255:1};
}
export const harmonies:Record<string,number[]>={Complementary:[0,180],Analogous:[-30,0,30],Triadic:[0,120,240],"Split-complementary":[0,150,210],Tetradic:[0,90,180,270],Monochromatic:[0,0,0,0,0]};
export function harmony(c:Color,mode:string){
  return harmonies[mode].map((offset,i)=>({...c,h:hue(c.h+offset),l:mode==="Monochromatic"?[20,35,50,65,80][i]:c.l}));
}
export const steps=[50,100,200,300,400,500,600,700,800,900,950];
export function scale(c:Color){
  return [1,.92,.8,.64,.4,0,-.16,-.32,-.48,-.64,-.8].map(t=>({...c,l:t>=0?c.l+(100-c.l)*t:c.l*(1+t)}));
}
export function cssName(name:string){return /^[a-zA-Z][a-zA-Z0-9_-]{0,39}$/.test(name);}
export function randomColor():Color{return {h:Math.random()*360,s:55+Math.random()*35,l:40+Math.random()*25,a:1};}
export function representations(c:Color){
  const [r,g,b]=rgb(c),v=c.l+c.s/100*Math.min(c.l,100-c.l),s=v?200*(1-c.l/v):0;
  const n=(x:number)=>Math.round(x*100)/100;
  return {HEX:hex(c,c.a<1),RGB:c.a<1?`rgba(${r}, ${g}, ${b}, ${n(c.a)})`:`rgb(${r}, ${g}, ${b})`,
    HSL:`hsl(${n(c.h)}, ${n(c.s)}%, ${n(c.l)}%${c.a<1?" / "+n(c.a):""})`,
    HSV:`hsv(${n(c.h)}, ${n(s)}%, ${n(v)}%${c.a<1?" / "+n(c.a):""})`,"CSS var":"--color: "+(c.a<1?hex(c,true):hex(c))+";"};
}
export function ink(c:Color){
  const [r,g,b]=rgb(c).map(n=>{const v=n/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
  const luminance=.2126*r+.7152*g+.0722*b;
  return (luminance+.05)/.05 >= 1.05/(luminance+.05)?"#000000":"#ffffff";
}
