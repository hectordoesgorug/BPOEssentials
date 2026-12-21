import { checkFiles, type OutputFile, zipEstimate } from "./files";
import { pdfLimits } from "./pdf-limits";

export function checkPdfBatch(files:readonly File[],pages:readonly number[],mobile:boolean){
  const limits=pdfLimits(mobile);
  checkFiles(files,mobile?3:5,limits.input,limits.total);
  if(pages.some(n=>!Number.isSafeInteger(n)||n<1)||pages.reduce((sum,n)=>sum+n,0)>limits.pages)
    throw Error("The combined PDF page count exceeds the limit.");
}

export function checkPdfOutputs(outputs:OutputFile[],limit:number,archive:boolean){
  const bytes=archive?zipEstimate(outputs):outputs.reduce((sum,item)=>sum+item.file.size,0);
  if(bytes>limit)throw Error("The retained output or ZIP exceeds the limit.");
}
