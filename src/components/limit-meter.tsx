import type { PlatformLimit } from "@/lib/platform-limits";

export function LimitMeter({ item, count, label = item.name, compact = false, hideKind = false }: { item: PlatformLimit; count: number; label?: string; compact?: boolean; hideKind?: boolean }) {
  const limit = item.limit;
  const exceeded = limit !== null && count > limit;
  const kind = item.kind === "restriction" ? "Platform limit" : item.kind === "guideline" ? "Guideline" : item.kind === "comparison" ? "Comparison limit" : item.kind === "custom" ? "Custom limit" : "Unverified";
  const warning = item.kind === "guideline"
    ? `Above the ${limit?.toLocaleString()}-character guideline by ${(count - (limit ?? 0)).toLocaleString()}.`
    : item.kind === "custom"
      ? `Over your custom limit of ${limit?.toLocaleString()} by ${(count - (limit ?? 0)).toLocaleString()}.`
      : `Over the ${limit?.toLocaleString()} character limit by ${(count - (limit ?? 0)).toLocaleString()}.`;
  return <div className="limit-meter">
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h3 className="font-medium">{label}</h3>
      <span className="text-sm tabular-nums text-muted-foreground">
      {limit === null ? `${count.toLocaleString()} characters` : `${count.toLocaleString()} / ${limit.toLocaleString()}`}{(!hideKind || item.kind === "guideline" || item.kind === "unverified" || item.kind === "custom") && " · " + kind}
      </span>
    </div>
    {limit !== null && <progress className="limit-progress mt-2" aria-label={`${label} character limit`} value={Math.min(count, limit)} max={limit} />}
    {exceeded && <p role="status" className="mt-1 text-sm font-medium text-error">{warning}</p>}
    {!compact && <>
      <p className="mt-1 text-sm text-muted-foreground">{item.caveat}</p>
      {item.source && <a className="mt-1 inline-block text-sm text-accent underline underline-offset-2" href={item.source} target="_blank" rel="noreferrer">Source <span className="sr-only">for {label} (opens in a new tab)</span></a>}
      {item.relatedSource && <a className="mt-1 ml-3 inline-block text-sm text-accent underline underline-offset-2" href={item.relatedSource} target="_blank" rel="noreferrer">Related details <span className="sr-only">for {label} (opens in a new tab)</span></a>}
    </>}
  </div>;
}
