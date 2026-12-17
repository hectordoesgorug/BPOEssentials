"use client";
import { useEffect, useState } from "react";
import { deviceReport, reportText, type ReportGroup } from "@/lib/device-information";
import { download } from "@/components/workbench";
import { button, Panel, CopyButton } from "./shared";

export function DeviceInformation() {
  const [groups, setGroups] = useState<ReportGroup[]>([]);
  useEffect(() => { let live = true; void deviceReport().then(result => { if (live) setGroups(result); }); return () => { live = false; }; }, []);
  const report = reportText(groups);
  return <>
    <p className="mb-4 text-sm text-muted-foreground">Browsers may reduce or change reported values. Website storage is separate from physical disk space.</p>
    {groups.map(group => <Panel title={group.title} key={group.title}>
      <dl className="grid gap-2 sm:grid-cols-2">{group.entries.map(([key, value]) => <div key={key} className="rounded-lg border p-3">
        <dt className="text-sm text-muted-foreground">{key}</dt><dd className="font-medium">{value}</dd>
      </div>)}</dl>
    </Panel>)}
    {groups.length > 0 && <div className="mb-4 flex flex-wrap gap-2"><CopyButton label="Copy Report" value={report} />
      <button className={button} onClick={() => download("device-information.txt", report, "text/plain")}>Download TXT</button></div>}
    <Panel title="Check native specifications"><ul className="list-disc space-y-2 pl-5">
      <li>Windows — Open Settings → System → About for processor and installed RAM. Use Task Manager → Performance for graphics and disks.</li>
      <li>macOS — Open Apple menu → About This Mac. Use System Information for more detail.</li>
      <li>Linux — Check Settings → About where available. Run <code>lscpu</code>, <code>free -h</code> and <code>lsblk</code> in a terminal for hardware details.</li>
    </ul></Panel>
  </>;
}
