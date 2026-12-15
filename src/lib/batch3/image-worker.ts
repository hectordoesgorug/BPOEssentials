import { processImage, type ImageOptions } from "./images";

self.addEventListener("message", async ({data}: MessageEvent<{file:Blob; options:ImageOptions}>) => {
  try { self.postMessage({ result:await processImage(data.file,data.options) }); }
  catch (error) { self.postMessage({ error:error instanceof Error ? error.message : "Image processing failed." }); }
});
