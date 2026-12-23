"use client";
import { useCallback, useEffect, useState, type ReactNode, type RefObject } from "react";
import { MoveHorizontal, Scan, ZoomIn, ZoomOut } from "lucide-react";
import styles from "./preview-toolbar.module.css";

export type PreviewMode="page"|"width"|"manual";
export type PageSize={width:number;height:number};
export const pagePixels=(size:PageSize,zoom:number)=>({width:size.width*4/3*zoom/100,height:size.height*4/3*zoom/100});

export function usePreviewZoom(size:PageSize) {
  const [node,setNode]=useState<HTMLDivElement|null>(null);
  const viewport=useCallback((element:HTMLDivElement|null)=>setNode(element),[]);
  const [mode,setMode]=useState<PreviewMode>("page"),[manual,setManual]=useState(100);
  const [fit,setFit]=useState({page:50,width:50});
  useEffect(()=>{
    if(!node)return;
    const update=()=>{
      const css=getComputedStyle(node);
      const w=node.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight)-2;
      const h=node.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom)-2;
      if(w<=0||h<=0||size.width<=0||size.height<=0)return;
      const width=Math.max(1,Math.min(200,Math.floor(w/(size.width*4/3)*100)));
      const page=Math.max(1,Math.min(width,Math.floor(h/(size.height*4/3)*100)));
      setFit(v=>v.page===page&&v.width===width?v:{page,width});
    };
    const observer=new ResizeObserver(update);observer.observe(node);update();
    return ()=>observer.disconnect();
  },[node,size.width,size.height]);
  const zoom=mode==="manual"?manual:fit[mode];
  function changeZoom(delta:number){setManual(Math.max(10,Math.min(200,zoom+delta)));setMode("manual");}
  return {viewport,mode,zoom,changeZoom,setMode};
}

export function PreviewToolbar({zoom,mode,onZoom,onFit,barRef}:{zoom:number;mode:PreviewMode;
  onZoom:(delta:number)=>void;onFit:(mode:"page"|"width")=>void;barRef?:RefObject<HTMLDivElement|null>}) {
  return <div ref={barRef} className={styles.toolbar} role="group" aria-label="Preview zoom">
    <button type="button" title="Zoom out" aria-label="Zoom out" disabled={zoom<=10} onClick={()=>onZoom(-10)}><ZoomOut size={18}/></button>
    <span aria-live="polite">{zoom}%</span>
    <button type="button" title="Zoom in" aria-label="Zoom in" disabled={zoom>=200} onClick={()=>onZoom(10)}><ZoomIn size={18}/></button>
    <button type="button" title="Fit page" aria-pressed={mode==="page"} onClick={()=>onFit("page")}><Scan size={17}/>Fit page</button>
    <button type="button" title="Fit width" aria-pressed={mode==="width"} onClick={()=>onFit("width")}><MoveHorizontal size={17}/>Fit width</button>
  </div>;
}

export function PreviewWindow({controls,children,label}:{controls:ReturnType<typeof usePreviewZoom>;children:ReactNode;label:string}) {
  const attach=controls.viewport;
  const bind=useCallback((element:HTMLDivElement|null)=>attach(element),[attach]);
  return <div className={styles.window}>
    <PreviewToolbar zoom={controls.zoom} mode={controls.mode} onZoom={controls.changeZoom} onFit={controls.setMode}/>
    <div className={styles.viewport} ref={bind} aria-label={label}>{children}</div>
  </div>;
}

export function PreviewPage({size,zoom,children}:{size:PageSize;zoom:number;children:ReactNode}) {
  const pixels=pagePixels(size,zoom);
  return <div className={styles.sheet} style={{width:pixels.width,aspectRatio:`${size.width} / ${size.height}`}}>{children}</div>;
}
