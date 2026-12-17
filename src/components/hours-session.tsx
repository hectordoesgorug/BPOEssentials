"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { HoursResult, ShiftInput } from "@/lib/schedule";
import type { Currency } from "@/lib/batch3/invoice-calculation";

export type HoursSnapshot = { rows: (ShiftInput & { day: string })[]; result: HoursResult; rate: string; currency: Currency; multiplier: string };
const Context = createContext<{ snapshot?: HoursSnapshot; publish: (value?: HoursSnapshot) => void } | null>(null);
export function HoursSession({ children }: { children: ReactNode }) {
  const [snapshot, publish] = useState<HoursSnapshot>();
  useEffect(() => {
    const reset = (event: Event) => {
      if ((event as CustomEvent<string>).detail === "work-hours-calculator") publish(undefined);
    };
    window.addEventListener("bpo-tool-reset", reset);
    return () => window.removeEventListener("bpo-tool-reset", reset);
  }, []);
  return <Context value={{ snapshot, publish }}>{children}</Context>;
}
export function useHoursSession() { return useContext(Context)!; }
