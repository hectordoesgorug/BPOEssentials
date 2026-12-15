import { processImage, type ImageOptions, type ImageResult } from "./images";

export function processImageFile(file: File, options: ImageOptions, signal: AbortSignal): Promise<ImageResult> {
  if (typeof OffscreenCanvas !== "function" || typeof Worker !== "function") return processImage(file,options,signal);
  signal.throwIfAborted();
  const worker = new Worker(new URL("./image-worker.ts", import.meta.url), { type:"module" });
  return new Promise((resolve,reject) => {
    const cleanup = () => { worker.terminate(); signal.removeEventListener("abort",abort); };
    const abort = () => { cleanup(); reject(signal.reason); };
    signal.addEventListener("abort",abort,{ once:true });
    worker.onmessage = ({ data }: MessageEvent<{result?:ImageResult;error?:string}>) => {
      cleanup();
      if (data.result) resolve(data.result);
      else reject(Error(data.error ?? "Image processing failed."));
    };
    worker.onerror = () => {
      cleanup();
      processImage(file,options,signal).then(resolve,reject);
    };
    worker.postMessage({ file,options });
  });
}
