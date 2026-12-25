// Boundaries reviewed against the authoritative notice file. Each marker is a complete heading line.
export const noticeHeadings = [
  "BPO Essentials — third-party notices",
  "string-hash 1.1.3 — The Dark Sky Company, CC0-1.0 (https://creativecommons.org/publicdomain/zero/1.0/).",
  "next 16.5.1 (MIT)",
  "react 19.3.1 (MIT)",
  "clsx 2.1.1 (MIT)",
  "tailwind-merge 3.7.3 (MIT)",
  "lucide-react 1.91.0 (ISC)",
  "tailwindcss 4.3.5 (MIT)",
  "@swc/helpers 0.5.24 (Apache-2.0)",
  "Next.js bundled strip-ansi 6.0.0 (MIT)",
  "Next.js bundled web-vitals 6.2.1 (Apache-2.0)",
  "core-js 3.38.1 (MIT)",
  "object-assign 4.1.1 (MIT)",
  "whatwg-fetch 3.0.0 (MIT)",
  "cross-env 10.1.0 (MIT)",
  "styled-jsx 5.1.6 (MIT)",
  "sharp 0.35.6 (Apache-2.0)",
  "@img/colour 1.1.0 (MIT)",
  "detect-libc 2.1.2 (Apache-2.0)",
  "semver 6.3.2 (ISC)",
  "Next.js bundled @hapi/accept 5.0.2 (BSD-3-Clause)",
  "Next.js bundled @mswjs/interceptors 0.45.9 (MIT)",
  "Next.js bundled @opentelemetry/api 1.6.0 (Apache-2.0)",
  "Next.js bundled busboy 1.6.0 (MIT)",
  "Next.js bundled bytes 3.1.1 (MIT)",
  "Next.js bundled content-disposition 0.5.3 (MIT)",
  "Next.js bundled content-type 1.0.4 (MIT)",
  "Next.js bundled cookie 0.4.1 (MIT)",
  "Next.js bundled debug 4.1.1 (MIT)",
  "Next.js bundled edge-runtime 4.0.1 (MIT)",
  "Next.js bundled fast-jwt 6.3.5 (Apache-2.0)",
  "Next.js bundled fresh 0.5.2 (MIT)",
  "Next.js bundled hash.js 1.1.7 (MIT)",
  "Next.js bundled image-size 1.2.1 (MIT)",
  "Next.js bundled ipaddr.js 2.2.0 (MIT)",
  "Next.js bundled is-animated Next.js 16.5.1 (MIT)",
  "Next.js bundled nanoid 3.1.32 (MIT)",
  "Next.js bundled p-queue 6.6.2 (MIT)",
  "Next.js bundled path-browserify 1.0.1 (MIT)",
  "Next.js bundled path-to-regexp 6.3.0 (MIT)",
  "Next.js bundled picomatch 4.0.1 (MIT)",
  "Next.js bundled send 0.18.0 (MIT)",
  "Next.js bundled source-map 0.6.1 (BSD-3-Clause)",
  "Next.js bundled stacktrace-parser 0.1.10 (MIT)",
  "Next.js bundled ws 8.2.3 (MIT)",
  "Batch 3 development components",
  "fflate 0.8.4",
  "pdf-lib 1.17.1",
  "@pdf-lib/standard-fonts 1.0.0",
  "@pdf-lib/upng 1.0.1",
  "pako 1.0.11",
  "tslib 1.14.1",
  "tslib 1.14.1 copyright notice",
  "base64-arraybuffer routines in @pdf-lib/standard-fonts",
  "Adobe Font Metrics for the 14 core PDF fonts",
  "diff 9.0.0 — BSD-3-Clause",
  "EFF Long Wordlist — Electronic Frontier Foundation",
  "qrcode-generator 2.0.4 — MIT",
  "jsqr 1.4.0 — Apache-2.0",
  "OCR WebAssembly and DOCX redistribution notices",
  "Tesseract.js worker bundled notices",
  "docx 9.17.0",
  "nanoid 6.0.2",
  "Bundled OCR JavaScript licenses",
  "buffer",
  "ieee754",
  "libphonenumber-js 1.13.19 (MIT)",
  "Google libphonenumber metadata (Apache-2.0)",
  "Unicode CLDR 48 - English phone region labels (Unicode-3.0)"
] as const;

export function noticeSections(source:string) {
  const lines=source.match(/[^\n]*\n|[^\n]+$/g)??[];
  const offsets:number[]=[];
  let offset=0;
  for(const line of lines){offsets.push(offset);offset+=line.length;}
  let previous=-1;
  const starts=noticeHeadings.map(heading=>{
    const index=lines.findIndex(line=>line.replace(/[\r\n]+$/,"")===heading);
    if(index<=previous)throw Error("Third-party notice headings changed.");
    previous=index;
    return offsets[index];
  });
  return noticeHeadings.map((heading,index)=>({heading,text:source.slice(starts[index],starts[index+1]??source.length)}));
}
