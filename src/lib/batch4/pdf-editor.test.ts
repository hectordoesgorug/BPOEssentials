import { expect, test } from "vitest";
import { blankView, commit, editorLimits, emptyEditor, exportEditor, overlayAt, overlayMatrix, redo, undo, validateEditor } from "./pdf-editor";

test("page views and overlay matrices round trip at all rotations",()=>{
  for(const rotation of [0,90,180,270]){
    const view=blankView(400,600,rotation);
    const pdf=view.convertToPdfPoint(45,70);
    expect(view.convertToViewportPoint(pdf[0],pdf[1])).toEqual([45,70]);
    const overlay=overlayAt(view,45,70,80,30,"Rectangle");
    const [a,b,c,d,x,y]=overlayMatrix(overlay,view);
    expect([x,y,a*80+c*30+x,b*80+d*30+y]).toEqual(
      expect.arrayContaining([expect.closeTo(45),expect.closeTo(70),expect.closeTo(125),expect.closeTo(100)]));
  }
});
test("history restores deleted pages and clears redo after an edit",()=>{
  const limits=editorLimits(true),page={id:"p",index:0,width:400,height:600,rotation:0};
  const second={...page,id:"q"},object=overlayAt(blankView(400,600,0),10,10,40,20,"Text");
  const present={pages:[page,second],objects:{q:[object]}};
  const start={past:[],present:emptyEditor(),future:[]};
  const first=commit(start,present,limits),deleted=commit(first,{pages:[page],objects:{}},limits);
  expect(undo(deleted).present.objects.q).toEqual([object]);
  expect(redo(undo(deleted)).present.pages).toEqual([page]);
  expect(commit(undo(deleted),present,limits).future).toEqual([]);
});
test("editor rejects excessive objects and freehand points",()=>{
  const limits=editorLimits(true),page={id:"p",index:0,width:400,height:600,rotation:0};
  const o=overlayAt(blankView(400,600,0),10,10,40,20,"Freehand");
  expect(()=>validateEditor({pages:[page],objects:{p:[{...o,points:Array(1001).fill({x:0,y:0})}]}},limits)).toThrow();
  expect(()=>validateEditor({pages:[page],objects:{p:Array(101).fill(o)}},limits)).toThrow();
});
test("desktop ceilings accept 1,000 objects and 50,000 points",()=>{
  const page={id:"p",index:0,width:400,height:600,rotation:0};
  const base=overlayAt(blankView(400,600,0),10,10,40,20,"Rectangle");
  const objects=Array.from({length:1000},(_,i)=>({...base,id:String(i),
    ...(i<200?{kind:"Freehand" as const,points:Array(250).fill({x:.5,y:.5})}:{})}));
  // Spread across pages to respect the per-page ceiling.
  const pages=Array.from({length:5},(_,i)=>({...page,id:String(i)}));
  const state={pages,objects:Object.fromEntries(pages.map((p,i)=>[p.id,objects.slice(i*200,(i+1)*200)]))};
  expect(()=>validateEditor(state,editorLimits(false))).not.toThrow();
  expect(()=>validateEditor({...state,objects:{...state.objects,"0":[...state.objects["0"],base]}},editorLimits(false))).toThrow();
});
test("exports a desktop object ceiling and reopens the PDF",async()=>{
  const pages=Array.from({length:5},(_,i)=>({id:String(i),index:i,width:400,height:600,rotation:0}));
  const base=overlayAt(blankView(400,600,0),10,10,40,20,"Rectangle");
  const objects=Object.fromEntries(pages.map(p=>[p.id,Array.from({length:200},(_,i)=>({...base,id:p.id+":"+i}))]));
  const blob=await exportEditor({pages,objects},editorLimits(false),new AbortController().signal,()=>{});
  const {PDFDocument}=await import("pdf-lib");
  expect((await PDFDocument.load(await blob.arrayBuffer())).getPageCount()).toBe(5);
},60000);
