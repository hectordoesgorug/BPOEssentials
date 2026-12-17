"use client";
import { useEffect, useRef, useState } from "react";
import { emptyKeyboard, updateKeyboard, mainPositions, navigationPositions, keypadPositions, keyLabel, type KeyPosition } from "@/lib/keyboard-test";
import { Segmented } from "@/components/segmented";
import { button, primary, Panel } from "./shared";

const shortLabels: Record<string, string> = {
  PrintScreen: "PrtSc", ScrollLock: "ScrLk", CapsLock: "Caps", PageUp: "PgUp", PageDown: "PgDn",
  ContextMenu: "Menu", NumLock: "Num", NumpadDivide: "/", NumpadMultiply: "*", NumpadSubtract: "−",
  NumpadAdd: "+", NumpadEnter: "Enter", NumpadDecimal: ".",
};
function KeyboardGrid({ positions, columns, width, state }: {
  positions: KeyPosition[]; columns: number; width: string; state: ReturnType<typeof emptyKeyboard>;
}) {
  return <div className="grid shrink-0" style={{ width, gridTemplateColumns: "repeat(" + columns + ", minmax(0, 1fr))", gridTemplateRows: "repeat(6, 2.6rem)" }}>
    {positions.map(({ code, row, column, width: span, height }) => {
      const pressed = state.pressed.includes(code), tested = state.tested.includes(code);
      const label = shortLabels[code] ?? keyLabel(code);
      return <span key={code} title={code + (pressed ? ", pressed" : tested ? ", tested" : ", untested")}
        style={{ gridColumn: column + " / span " + span, gridRow: row + " / span " + height }}
        className={"relative m-[2px] grid min-w-0 place-items-center overflow-hidden rounded-md border text-xs font-medium " +
          (pressed ? "border-accent bg-accent text-surface" : tested ? "border-success bg-surface text-success" : "border-control bg-surface")}>
        <span aria-hidden="true" className="max-w-full overflow-hidden whitespace-nowrap">{label}</span>
        {tested && !pressed && <span aria-hidden="true" className="absolute right-1 top-1 size-1.5 rounded-full bg-success" />}
        <span className="sr-only">{code}, {pressed ? "pressed" : tested ? "tested" : "untested"}</span>
      </span>;
    })}
  </div>;
}

export function KeyboardTester() {
  const [layout, setLayout] = useState("Full size"), [state, setState] = useState(emptyKeyboard), [active, setActive] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  function release() { setActive(false); setState(s => ({ ...s, pressed: [], modifiers: [] })); }
  function start() { setActive(true); area.current?.focus(); }
  useEffect(() => {
    const handle = () => { if (document.hidden) { setActive(false); setState(s => ({ ...s, pressed: [], modifiers: [] })); } };
    document.addEventListener("visibilitychange", handle);
    return () => document.removeEventListener("visibilitychange", handle);
  }, []);
  return <>
    <Panel title="Keyboard layout">
      <Segmented label="Representation" value={layout} options={["Full size", "Compact"]} onChange={setLayout} />
      <p className="text-sm text-muted-foreground">Start the test to record focused keys. System shortcuts may be intercepted. Mobile keyboards may not provide physical key codes.</p>
      <div ref={area} tabIndex={-1} role="group" aria-label="Keyboard test area"
        className="rounded-lg border-2 border-control p-4 focus-visible:outline-2 focus-visible:outline-accent"
        onBlur={release} onKeyDown={e => { if (active && e.target === e.currentTarget) setState(s => updateKeyboard(s, e, true)); }}
        onKeyUp={e => { if (active && e.target === e.currentTarget) setState(s => updateKeyboard(s, e, false)); }}>
        <span role="status">{active ? "Testing active. Press keys here." : "Select Start to test keys."}</span>
      </div>
      <div className="mx-auto grid w-full max-w-xs grid-cols-2 gap-2">
        <button className={primary} onClick={start}>Start</button>
        <button className={button} onClick={() => { setActive(false); setState(emptyKeyboard()); }}>Reset</button>
      </div>
      <dl className="grid gap-2 sm:grid-cols-2">
        {[["Last key", state.key], ["Code", state.code], ["Modifiers", state.modifiers.join(" + ")], ["Simultaneous keys", state.pressed.join(" + ")]].map(([label, value]) =>
          <div key={label} className="rounded-lg border p-3"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="break-all font-medium">{value || "None"}</dd></div>)}
      </dl>
    </Panel>
    <Panel title="Key states">
      <p className="text-sm">Pressed keys use the accent fill. Tested keys have a green marker. Unmarked keys have not been tested.</p>
      <p className="text-sm text-muted-foreground">Scroll horizontally to see the complete layout on narrow screens.</p>
      <div role="region" tabIndex={0} aria-label="Keyboard representation" className="relative min-w-0 max-w-full overflow-x-auto pb-2 focus-visible:outline-2 focus-visible:outline-accent">
        <div className="flex w-max gap-2">
          <KeyboardGrid positions={mainPositions} columns={60} width="35rem" state={state} />
          {layout === "Full size" && <>
            <KeyboardGrid positions={navigationPositions} columns={12} width="7.5rem" state={state} />
            <KeyboardGrid positions={keypadPositions} columns={16} width="9.5rem" state={state} />
          </>}
        </div>
      </div>
    </Panel>
  </>;
}
