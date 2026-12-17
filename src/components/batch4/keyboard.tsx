"use client";
import { useEffect, useState } from "react";
import { emptyKeyboard, updateKeyboard, keyRows, extraRows, keyLabel } from "@/lib/keyboard-test";
import { button, Panel, Select } from "./shared";
export function KeyboardTester() {
  const [layout, setLayout] = useState("Full size"), [state, setState] = useState(emptyKeyboard), [active, setActive] = useState(false);
  function release() { setActive(false); setState(s => ({ ...s, pressed: [], modifiers: [] })); }
  useEffect(() => {
    const handle = () => { if (document.hidden) { setActive(false); setState(s => ({ ...s, pressed: [], modifiers: [] })); } };
    document.addEventListener("visibilitychange", handle);
    return () => document.removeEventListener("visibilitychange", handle);
  }, []);
  return <>
    <Panel title="Keyboard layout">
      <Select label="Representation" value={layout} options={["Full size", "Compact"]} onChange={setLayout} />
      <p className="text-sm text-muted-foreground">Focus the test area to record keys during this test. System shortcuts may be intercepted. Mobile keyboards may not provide physical key codes.</p>
      <div tabIndex={0} role="group" aria-label="Keyboard test area" className="rounded-lg border-2 border-control p-4 focus-visible:outline-2 focus-visible:outline-accent"
        onFocus={() => setActive(true)} onBlur={release}
        onKeyDown={e => { if (e.target === e.currentTarget) setState(s => updateKeyboard(s, e, true)); }}
        onKeyUp={e => { if (e.target === e.currentTarget) setState(s => updateKeyboard(s, e, false)); }}>
        {active ? "Testing active. Press keys here." : "Focus here to test keys."}
      </div>
      <button className={button + " justify-self-start"} onClick={() => setState(emptyKeyboard())}>Reset</button>
      <dl className="grid gap-2 sm:grid-cols-2">
        {[["Last key", state.key], ["Code", state.code], ["Modifiers", state.modifiers.join(" + ")], ["Simultaneous keys", state.pressed.join(" + ")]].map(([label, value]) =>
          <div key={label} className="rounded-lg border p-3"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="break-all font-medium">{value || "None"}</dd></div>)}
      </dl>
    </Panel>
    <Panel title="Key states">
      <p className="text-sm">Pressed keys use the accent fill. Tested keys have a marked border. Unmarked keys have not been tested.</p>
      <p className="text-sm text-muted-foreground">Scroll horizontally to see the complete layout on narrow screens.</p>
      <div role="region" tabIndex={0} aria-label="Keyboard representation" className="relative min-w-0 max-w-full overflow-x-auto pb-2 focus-visible:outline-2 focus-visible:outline-accent">
        <div className="flex w-max gap-3">
          {[keyRows, ...(layout === "Full size" ? [extraRows.slice(0, 5), extraRows.slice(5)] : [])].map((section, sectionIndex) =>
            <div key={sectionIndex} className={"grid content-start gap-1 " + (sectionIndex === 0 ? "w-[35rem]" : sectionIndex === 1 ? "w-32" : "w-44")}>
              {section.map((row, i) => <div key={i} className="flex gap-1">
                {row.map(code => {
                  const pressed = state.pressed.includes(code), tested = state.tested.includes(code);
                  return <span key={code} style={{ flex: code === "Space" ? "5 1 0%" : keyLabel(code).length > 4 ? "1.8 1 0%" : "1 1 0%" }} title={code + (pressed ? ", pressed" : tested ? ", tested" : ", untested")}
                    className={"relative min-w-0 whitespace-nowrap rounded-md border px-1 py-2 text-center text-xs font-medium " +
                      (pressed ? "border-accent bg-accent text-surface" : tested ? "border-success text-success" : "border-control")}>
                    <span aria-hidden="true">{keyLabel(code)}{tested && !pressed && " ✓"}</span>
                    <span className="sr-only">{code}, {pressed ? "pressed" : tested ? "tested" : "untested"}</span>
                  </span>;
                })}
              </div>)}
            </div>)}
        </div>
      </div>
    </Panel>
  </>;
}
