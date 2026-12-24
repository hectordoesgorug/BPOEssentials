import { useEffect, useState } from "react";
import type { Meta } from "@/lib/records";

export function useRecordConfirmation(record: Meta | undefined, generation: number | undefined) {
  const key = record && [generation, record.id, record.revision].join(":");
  const [target, setTarget] = useState<string>();
  const armed = !!target && target === key;
  if (target && !armed) setTarget(undefined);

  function cancel() { setTarget(undefined); }
  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(cancel, 5000);
    function escape(event: KeyboardEvent) { if (event.key === "Escape") cancel(); }
    window.addEventListener("keydown", escape);
    return () => { window.clearTimeout(timer); window.removeEventListener("keydown", escape); };
  }, [armed]);

  function activate() {
    setTarget(armed ? undefined : key);
    return armed;
  }
  return { armed, activate, cancel };
}
