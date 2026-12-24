"use client";

import { BrushCleaning } from "lucide-react";
import { useEffect, useRef, useState, type ButtonHTMLAttributes } from "react";

export function ClearButton({ description, children, confirming = false, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { description: string; confirming?: boolean }) {
  const button = useRef<HTMLButtonElement>(null);
  const [hovered, setHovered] = useState(false), [focused, setFocused] = useState(false);
  const [position, setPosition] = useState<{ left: number; top: number; width: number; above: boolean }>();
  const open = !confirming && (hovered || focused);
  useEffect(() => {
    if (!open) return;
    function place() {
      const rect = button.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(272, window.innerWidth - 16);
      const above = rect.top > 90;
      setPosition({ width, above, left: Math.max(8, Math.min(window.innerWidth - width - 8, rect.left + rect.width / 2 - width / 2)),
        top: above ? rect.top - 6 : rect.bottom + 6 });
    }
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => { window.removeEventListener("scroll", place, true); window.removeEventListener("resize", place); };
  }, [open]);
  return <>
    <button {...props} className={`clear-action ${props.className ?? ""}`} aria-label={confirming ? "Confirm Clear" : typeof children === "string" ? children : undefined} ref={button} aria-description={description}
      onMouseEnter={e => { setHovered(true); props.onMouseEnter?.(e); }}
      onMouseLeave={e => { setHovered(false); props.onMouseLeave?.(e); }}
      onFocus={e => { setFocused(e.currentTarget.matches(":focus-visible")); props.onFocus?.(e); }}
      onBlur={e => { setFocused(false); props.onBlur?.(e); }}
      onKeyDown={e => { if (e.key === "Escape") { setFocused(false); setHovered(false); } props.onKeyDown?.(e); }}>
      <BrushCleaning size={16} aria-hidden /> {confirming ? "Confirm Clear" : "Clear"}
    </button>
    {open && position && <span role="tooltip" aria-hidden="true" className="clear-tooltip"
      style={{ left: position.left, top: position.top, width: position.width, transform: position.above ? "translateY(-100%)" : undefined }}>{description}</span>}
  </>;
}
