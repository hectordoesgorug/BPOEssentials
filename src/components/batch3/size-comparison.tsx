import { formatBytes } from "@/lib/device-information";
import { sizeChange } from "@/lib/batch3/files";

export function SizeComparison({ before, after }: { before: number; after: number }) {
  const change = sizeChange(before, after);
  return <>
    <div className="flex flex-wrap items-end gap-3">
      <div><span className="text-xs text-muted-foreground">Before</span><p className="text-lg font-semibold">{formatBytes(before)}</p></div>
      <span aria-hidden>→</span>
      <div><span className="text-xs text-muted-foreground">After</span><p className={"text-lg font-semibold "+(change.direction==="smaller"?"text-success":"")}>{formatBytes(after)}</p></div>
      <span className={"rounded-full px-2 py-1 text-xs font-medium "+(change.direction==="smaller"?"bg-success/10 text-success":"bg-hover text-muted-foreground")}>
        {change.direction==="unchanged"?"Unchanged":Math.abs(change.percent).toFixed(2)+"% "+change.direction}</span>
    </div>
    {change.direction==="larger"&&<p className="text-error">The output is larger. Retain the original file.</p>}
  </>;
}
