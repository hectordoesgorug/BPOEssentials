import { processImage, type ImageOptions } from "./images";
import { convertImage, type ConversionFormat } from "./image-conversion";

self.addEventListener("message", async ({data}: MessageEvent<{file:Blob; options:ImageOptions; conversion?:ConversionFormat}>) => {
  try { self.postMessage({ result:data.conversion?await convertImage(data.file,data.conversion,data.options.limits,data.options.outputLimit):
    await processImage(data.file,data.options) }); }
  catch (error) { self.postMessage({ error:error instanceof Error ? error.message : "Image processing failed." }); }
});
