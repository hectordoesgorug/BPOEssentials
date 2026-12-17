"use client";
import { useEffect, useState } from "react";
import { deviceReport, reportText, type ReportGroup } from "@/lib/device-information";
import { download } from "@/components/workbench";
import { button, Panel, CopyButton } from "./shared";

function ReportPanel({ group }: { group: ReportGroup }) {
  return <Panel title={group.title}>
    <dl className="grid gap-2">{group.entries.map(([key, value]) => <div key={key} className="min-w-0 rounded-lg border p-3">
      <dt className="text-sm text-muted-foreground">{key}</dt><dd className="break-words font-medium">{value}</dd>
    </div>)}</dl>
  </Panel>;
}

export function DeviceInformation() {
  const [groups, setGroups] = useState<ReportGroup[]>([]);
  useEffect(() => { let live = true; void deviceReport().then(result => { if (live) setGroups(result); }); return () => { live = false; }; }, []);
  const report = reportText(groups);
  return <>
    <p className="mb-4 text-sm text-muted-foreground">Browsers may reduce or change reported values. Website storage is separate from physical disk space.</p>
    <div className="grid min-w-0 gap-x-4 md:grid-cols-2">
    <div className="min-w-0">{groups.slice(0, 2).map(group => <ReportPanel key={group.title} group={group} />)}</div>
    <div className="min-w-0">{groups.slice(2).map(group => <ReportPanel key={group.title} group={group} />)}
    <Panel title="Check native specifications"><ul className="list-disc space-y-2 pl-5">
      <li>Windows — Open Settings → System → About for processor and installed RAM. Use Task Manager → Performance for graphics and disks.</li>
      <li>macOS — Open Apple menu → About This Mac. Use System Information for more detail.</li>
      <li>Linux — Check Settings → About where available. Run <code>lscpu</code>, <code>free -h</code> and <code>lsblk</code> in a terminal for hardware details.</li>
    </ul></Panel></div>
    </div>
    {groups.length > 0 && <div className="mb-4 flex flex-wrap gap-2"><CopyButton label="Copy Report" value={report} />
      <button className={button} onClick={() => download("device-information.txt", report, "text/plain")}>Download TXT</button></div>}
  </>;
}
