import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// Firefox can restore a stale disabled state over the server markup on reload.
// React's button types omit this Firefox-specific attribute.
export const controlledButton = { autoComplete: "off" };

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
