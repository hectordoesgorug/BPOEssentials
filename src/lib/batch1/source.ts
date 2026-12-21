export const textLimit=200000;
export async function readSource(file:File) {
  if(!/\.(txt|md|json)$/i.test(file.name)) throw Error("Choose a TXT, MD or JSON file.");
  if(file.size>textLimit*4) throw Error("File exceeds the text import limit.");
  let text:string;
  try { text=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer()); }
  catch { throw Error("Could not read UTF-8 text from this file."); }
  if(text.length>textLimit) throw Error("Text exceeds 200,000 characters.");
  return text;
}
