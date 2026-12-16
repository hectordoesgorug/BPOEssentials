import { processPdf, type PdfTask } from "./pdf-core";

self.addEventListener("message",async({data}:MessageEvent<PdfTask>)=>{
  try { self.postMessage({result:await processPdf(data,undefined,status=>self.postMessage({status}))}); }
  catch(error) { self.postMessage({error:error instanceof Error?error.message:"PDF processing failed."}); }
});
