"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { hasToolStorage } from "@/lib/tool-reset";
import { usePreferences } from "./preferences";

export function announceToolReset(id: string) {
  window.dispatchEvent(new CustomEvent("bpo-tool-reset", { detail: id }));
}

export function ResetControl({ onReset }: { onReset: () => Promise<boolean> }) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const armedRef = useRef(false);
  function disarm() {
    armedRef.current = false;
    clearTimeout(timer.current);
    setArmed(false);
  }
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { armedRef.current = false; clearTimeout(timer.current); setArmed(false); }
    };
    window.addEventListener("keydown", escape);
    return () => { clearTimeout(timer.current); window.removeEventListener("keydown", escape); };
  }, []);
  async function activate() {
    if (busy) return;
    setMessage("");
    if (!armedRef.current) {
      armedRef.current = true;
      setArmed(true);
      timer.current = setTimeout(disarm, 5000);
      return;
    }
    disarm();
    setBusy(true);
    try {
      const ok = await onReset();
      setMessage(ok ? "Tool reset." : "Reset failed. Saved data was preserved. Check storage and try again.");
    } catch {
      setMessage("Reset failed. Check storage and try again.");
    } finally { setBusy(false); }
  }
  return <div className="flex min-w-0 flex-col items-end">
    <button type="button" data-tool-reset="" disabled={busy} onClick={() => void activate()}
      className={"text-action whitespace-nowrap border " + (armed ? "border-error bg-error/10 text-error" : "border-control bg-surface")}>
      <RotateCcw size={17} aria-hidden />{armed ? "Confirm Reset" : "Reset"}
    </button>
    <span role="status" className="sr-only">{armed ? "Activate again within five seconds to reset this tool." : message}</span>
    {message && message !== "Tool reset." && <span className="text-xs text-error">{message}</span>}
  </div>;
}

export function ToolReset({ id }: { id: string }) {
  const { save } = usePreferences();
  return <ResetControl onReset={async () => {
    if (hasToolStorage(id)) return (await save({ action: "tool-reset", id })) === true;
    announceToolReset(id);
    return true;
  }} />;
}
