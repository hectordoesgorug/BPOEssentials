"use client";

import { useState, type ReactNode } from "react";
import { ResetControl } from "../tool-reset";

export function MediaWorkspace({ children }: { children: ReactNode }) {
  const [generation, setGeneration] = useState(0);
  return <><div className="mb-4 flex justify-end">
    <ResetControl onReset={async () => { setGeneration(n => n + 1); return true; }} />
  </div><div key={generation}>{children}</div></>;
}
