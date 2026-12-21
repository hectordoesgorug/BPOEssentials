export const styles=["Bold","Italic","Bold italic","Sans bold","Sans italic","Sans bold italic","Sans","Script","Bold script","Fraktur (Gothic)","Bold fraktur","Double-struck","Monospace","Fullwidth (vaporwave)","Small caps","Circled","Circled (filled)","Squared","Squared (filled)","Parenthesized","Superscript","Subscript","Upside down","Strikethrough","Underline","Double underline","Slashed","Spaced"] as const;
export type Style=typeof styles[number];
const ranges: Partial<Record<Style,number[]>>={
  Bold:[0x1d400,0x1d41a,0x1d7ce],Italic:[0x1d434,0x1d44e], "Bold italic":[0x1d468,0x1d482],
  "Sans bold":[0x1d5d4,0x1d5ee,0x1d7ec],"Sans italic":[0x1d608,0x1d622],"Sans bold italic":[0x1d63c,0x1d656],
  Sans:[0x1d5a0,0x1d5ba,0x1d7e2],Script:[0x1d49c,0x1d4b6],"Bold script":[0x1d4d0,0x1d4ea],
  "Fraktur (Gothic)":[0x1d504,0x1d51e],"Bold fraktur":[0x1d56c,0x1d586],"Double-struck":[0x1d538,0x1d552,0x1d7d8],
  Monospace:[0x1d670,0x1d68a,0x1d7f6],Circled:[0x24b6,0x24d0], "Circled (filled)":[0x1f150,0x1f150],Squared:[0x1f130,0x1f130],"Squared (filled)":[0x1f170,0x1f170],Parenthesized:[0x1f110,0x1f110]
};
const exceptions: Partial<Record<Style,Record<string,string>>> = {
  Italic:{h:"ℎ"},Script:{B:"ℬ",E:"ℰ",F:"ℱ",H:"ℋ",I:"ℐ",L:"ℒ",M:"ℳ",R:"ℛ",e:"ℯ",g:"ℊ",o:"ℴ"},
  "Fraktur (Gothic)":{C:"ℭ",H:"ℌ",I:"ℑ",R:"ℜ",Z:"ℨ"},
  "Double-struck":{C:"ℂ",H:"ℍ",N:"ℕ",P:"ℙ",Q:"ℚ",R:"ℝ",Z:"ℤ"},
  Circled:{"0":"⓪","1":"①","2":"②","3":"③","4":"④","5":"⑤","6":"⑥","7":"⑦","8":"⑧","9":"⑨"},
  "Circled (filled)":{"0":"⓿","1":"❶","2":"❷","3":"❸","4":"❹","5":"❺","6":"❻","7":"❼","8":"❽","9":"❾"}
};
const maps: Partial<Record<Style,[string,string]>> = {
  "Small caps":["abcdefghijklmnopqrstuvwxyz","ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ"],
  Superscript:["0123456789+-=()abcdefghijklmnoprstuvwxyz","⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖʳˢᵗᵘᵛʷˣʸᶻ"],
  Subscript:["0123456789+-=()aehijklmnoprstuvx","₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ"],
  "Upside down":["abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789","ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz∀𐐒Ɔ◖ƎℲפHIſ⋊˥WNOԀΌᴚS⊥∩ΛMX⅄Z0ƖᄅƐㄣϛ9ㄥ86"]
};
export function stylize(text:string, style:Style) {
  const map=maps[style], chars=map?Array.from(map[0]):[], out=map?Array.from(map[1]):[];
  const result=Array.from(text, c=>{
    if(exceptions[style]?.[c]) return exceptions[style]![c];
    if(map){const i=chars.indexOf(c);return i<0?c:out[i]??c;}
    if(style==="Fullwidth (vaporwave)") return c===" "?"　":c>="!"&&c<="~"?String.fromCodePoint(c.codePointAt(0)!+0xfee0):c;
    const mark=style==="Strikethrough"?"\u0336":style==="Underline"?"\u0332":style==="Double underline"?"\u0333":style==="Slashed"?"\u0338":"";
    if(mark) return /[\s\p{M}]/u.test(c)?c:c+mark;
    const r=ranges[style]; if(!r)return c;
    const n=c.charCodeAt(0);
    if(n>=65&&n<=90)return String.fromCodePoint(r[0]+n-65);
    if(n>=97&&n<=122)return String.fromCodePoint(r[1]+n-97);
    if(n>=48&&n<=57&&r[2])return String.fromCodePoint(r[2]+n-48);
    return c;
  });
  if(style==="Spaced")return Array.from(new Intl.Segmenter(undefined,{granularity:"grapheme"}).segment(text),x=>x.segment).join(" ");
  return (style==="Upside down"?result.reverse():result).join("");
}
