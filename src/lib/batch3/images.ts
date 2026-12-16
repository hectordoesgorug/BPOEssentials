import { inspect } from "./image-format";
import { geometry, type ResizeOptions } from "./image-geometry";
import { MiB, type ImageFormat } from "./files";

export type PixelLimits = { side: number; pixels: number };
export const desktopPixels = { side: 8192, pixels: 24e6 };
export const mobilePixels = { side: 4096, pixels: 12e6 };
export type ImageCanvas = HTMLCanvasElement | OffscreenCanvas;

export function surface(width: number, height: number, limits = desktopPixels): ImageCanvas {
  if (width < 1 || height < 1 || width > limits.side || height > limits.side || width * height > limits.pixels) {
    throw Error("The output dimensions exceed the pixel or side limit.");
  }
  if (typeof OffscreenCanvas === "function") return new OffscreenCanvas(width,height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function context(canvas: ImageCanvas): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D {
  const ctx = canvas.getContext("2d", { colorSpace: "srgb" }) as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx) throw Error("Canvas processing is unavailable.");
  return ctx;
}

export function dispose(canvas: ImageCanvas) {
  canvas.width = 0;
  canvas.height = 0;
}

export async function decode(file: Blob, limits = desktopPixels) {
  if (file.size === 0 || file.size > 25 * MiB) throw Error("Choose an image of up to 25 MiB.");
  const info = inspect(new Uint8Array(await file.arrayBuffer()),limits);
  if ((info.earlyXmp && info.orientation !== 1) ||
      (info.mime !== "image/jpeg" && info.metadata.some(label => label === "eXIf" || label === "EXIF"))) {
    throw Error("This EXIF orientation layout is unsupported.");
  }
  const source = new Blob([file], { type: info.mime });
  const bitmap = await createImageBitmap(source, { imageOrientation: "from-image" });
  const rotated = info.orientation >= 5;
  if (bitmap.width !== (rotated ? info.h : info.w) || bitmap.height !== (rotated ? info.w : info.h)) {
    bitmap.close();
    throw Error("This browser did not decode the image at the expected orientation.");
  }
  return { bitmap, info };
}

export function draw(bitmap: ImageBitmap, type: ImageFormat, background: string, limits: PixelLimits,
  resize?: ResizeOptions) {
  const { width, height } = bitmap;
  const box = resize ? geometry(width,height,resize) : { w:width,h:height,drawW:width,drawH:height,x:0,y:0 };
  const canvas = surface(box.w,box.h,limits);
  try {
    const ctx = context(canvas);
    if (type === "image/jpeg" || resize?.pad) {
      ctx.fillStyle = background;
      ctx.fillRect(0,0,box.w,box.h);
    }
    ctx.drawImage(bitmap,box.x,box.y,box.drawW,box.drawH);
    return canvas;
  } catch(error) { dispose(canvas); throw error; }
}

export async function encode(canvas: ImageCanvas, type: ImageFormat, quality: number, limit = 25 * MiB) {
  const q = type === "image/png" ? undefined : quality;
  const blob = "convertToBlob" in canvas ? await canvas.convertToBlob({ type, quality:q }) :
    await new Promise<Blob>((resolve,reject) => canvas.toBlob(data => data ? resolve(data) : reject(Error("Image encoding failed.")),type,q));
  if (blob.type !== type) throw Error("This browser cannot encode the selected format.");
  if (blob.size > limit) throw Error("The encoded image exceeds the output limit.");
  const result = inspect(new Uint8Array(await blob.arrayBuffer()),{ side:8192,pixels:24e6 });
  if (result.mime !== type || result.w !== canvas.width || result.h !== canvas.height) throw Error("Unexpected encoded image.");
  if (result.metadata.some(entry => entry !== "ICC" && entry !== "iCCP" && entry !== "ICCP")) {
    throw Error("The browser encoder attached unexpected image metadata.");
  }
  return { blob, width:result.w, height:result.h };
}

export type ImageOptions = {
  type?: ImageFormat; quality: number; background: string; limits: PixelLimits; outputLimit: number;
  resize?: ResizeOptions; target?: number;
};

export async function processImage(file: Blob, options: ImageOptions, signal?: AbortSignal) {
  if (options.target !== undefined && (!Number.isSafeInteger(options.target) || options.target <= 0)) throw Error("Enter a positive target size.");
  const { bitmap, info } = await decode(file,options.limits);
  const type = options.type ?? info.mime;
  let canvas: ImageCanvas | undefined;
  try {
    signal?.throwIfAborted();
    canvas = draw(bitmap,type,options.background,options.limits,options.resize);
    const quality = Math.max(.05,Math.min(.95,options.quality));
    const target = options.target;
    if (target === undefined || type === "image/png") {
      const output = await encode(canvas,type,quality,options.outputLimit);
      return { ...output, type, missed: target !== undefined && output.blob.size > target };
    }
    if (!Number.isSafeInteger(target) || target <= 0) throw Error("Enter a positive target size.");
    let smallest: Awaited<ReturnType<typeof encode>> | undefined;
    for (const trial of new Set([1,.86,.72,.57,.41,.26,.13,.05].map(scale => Math.max(.05,scale * quality)))) {
      signal?.throwIfAborted();
      // Keep only the best remaining fallback while testing the next quality.
      const result = await encode(canvas,type,trial,125 * MiB);
      if (result.blob.size <= Math.min(target,options.outputLimit)) return { ...result,type,missed:false };
      if (!smallest || result.blob.size < smallest.blob.size) smallest = result;
    }
    if (!smallest || smallest.blob.size > options.outputLimit) throw Error("The smallest encoded image exceeds the output limit.");
    return { ...smallest,type,missed:true };
  } finally {
    bitmap.close();
    if (canvas) dispose(canvas);
  }
}

export type ImageResult = Awaited<ReturnType<typeof processImage>>;
