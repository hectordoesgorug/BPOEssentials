import { processImage, type ImageOptions, type ImageResult } from "./images";
import { convertImage, type ConversionFormat } from "./image-conversion";

export function processImageFile(file: File, options: ImageOptions, signal: AbortSignal): Promise<ImageResult> {
  return runImageWorker(file,options,signal,()=>processImage(file,options,signal));
}

export function convertImageFile(file:File,type:ConversionFormat,options:ImageOptions,signal:AbortSignal){
  return runImageWorker(file,options,signal,()=>convertImage(file,type,options.limits,options.outputLimit,signal),type);
}

function runImageWorker<T>(file:File,options:ImageOptions,signal:AbortSignal,fallback:()=>Promise<T>,conversion?:ConversionFormat):Promise<T>{
  if (typeof OffscreenCanvas !== "function" || typeof Worker !== "function") return fallback();
  signal.throwIfAborted();
  const worker = new Worker(new URL("./image-worker.ts", import.meta.url), { type:"module" });
  return new Promise((resolve,reject) => {
    const cleanup = () => { worker.terminate(); signal.removeEventListener("abort",abort); };
    const abort = () => { cleanup(); reject(signal.reason); };
    signal.addEventListener("abort",abort,{ once:true });
    worker.onmessage = ({ data }: MessageEvent<{result?:T;error?:string}>) => {
      cleanup();
      if (data.result) resolve(data.result);
      else reject(Error(data.error ?? "Image processing failed."));
    };
    worker.onerror = () => {
      cleanup();
      fallback().then(resolve,reject);
    };
    worker.postMessage({ file,options,conversion });
  });
}
