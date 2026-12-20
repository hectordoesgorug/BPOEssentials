"use client";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { emptyKeyboard, updateKeyboard, mainPositions, navigationPositions, keypadPositions, keyLabel, type KeyPosition } from "@/lib/keyboard-test";
import { Segmented } from "@/components/segmented";
import { primary, Panel } from "./shared";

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

const subscribeDevice=()=>()=>{};
function mobileDevice(){
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    (/Mac/i.test(navigator.platform) && navigator.maxTouchPoints > 1) ||
    !!(navigator as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData?.mobile;
}
export function KeyboardTester() {
  const [layout, setLayout] = useState("Full size"), [state, setState] = useState(emptyKeyboard), [active, setActive] = useState(false);
  const unsupported=useSyncExternalStore(subscribeDevice,mobileDevice,()=>false);
  const area = useRef<HTMLDivElement>(null);
  function release() { setActive(false); setState(s => ({ ...s, pressed: [], modifiers: [] })); }
  function start() { if (unsupported) return; setActive(true); }
  useLayoutEffect(() => { if (active && !unsupported) area.current?.focus(); }, [active, unsupported]);
  useEffect(() => {
    if(!active||unsupported)return;
    const handle = () => { if (document.hidden) { setActive(false); setState(s => ({ ...s, pressed: [], modifiers: [] })); } };
    document.addEventListener("visibilitychange", handle);
    return () => document.removeEventListener("visibilitychange", handle);
  }, [active,unsupported]);
  return <>
    <Panel title="Keyboard layout">
      <Segmented label="Representation" value={layout} options={["Full size", "Compact"]} onChange={setLayout} disabled={unsupported}/>
      {unsupported && <p role="status" className="text-sm text-muted-foreground">Physical keyboard testing is unavailable on detected mobile devices.</p>}
      <p className="text-sm text-muted-foreground">Start the test to record focused keys. System shortcuts may be intercepted. Mobile keyboards may not provide physical key codes.</p>
      <div ref={area} tabIndex={-1} role="group" aria-hidden={!active} aria-label="Keyboard test area" aria-disabled={unsupported}
        className={active ? "rounded-lg border-2 border-control p-4 focus-visible:outline-2 focus-visible:outline-accent" : "sr-only"}
        onBlur={release} onKeyDown={e => { if (!unsupported && active && e.target === e.currentTarget) setState(s => updateKeyboard(s, e, true)); }}
        onKeyUp={e => { if (!unsupported && active && e.target === e.currentTarget) setState(s => updateKeyboard(s, e, false)); }}>
        {active&&<span role="status">Testing active. Press keys here.</span>}
      </div>
      <div className="flex justify-center">
        <button className={primary + " min-w-36"} disabled={unsupported} onClick={start}>Start</button>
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
