import { useLayoutEffect, useRef } from "react";

// React detaches refs before removing nodes. Capture only the control that
// still owns focus at that point, including when another tab removes the item.
export function useRemovalFocus(ids: string[], fallbackId: string) {
  const controls = useRef(new Map<string, HTMLButtonElement>());
  const removed = useRef<string[] | null>(null);

  useLayoutEffect(() => {
    const candidates = removed.current;
    removed.current = null;
    if (!candidates || document.activeElement !== document.body) return;
    const target = candidates.find(id => controls.current.has(id)) ?? ids[0];
    (controls.current.get(target) ?? document.getElementById(fallbackId))?.focus();
  });

  return (id: string) => (button: HTMLButtonElement | null) => {
    if (!button) return;
    controls.current.set(id, button);
    return () => {
      if (document.activeElement === button) {
        const index = ids.indexOf(id);
        removed.current = [...ids.slice(index + 1), ...ids.slice(0, index).reverse()];
      }
      controls.current.delete(id);
    };
  };
}
