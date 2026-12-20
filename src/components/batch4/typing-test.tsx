"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { enterTyping, newTypingSession, tickTyping, typingPassage, typingScore, type Difficulty } from "@/lib/typing-test";
import { button, field, Panel } from "./shared";
import { Segmented } from "../segmented";

function clockNow() { return performance.now(); }
function countdown(ms: number) {
  const seconds = Math.ceil(Math.max(0, ms) / 1000);
  return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
}
export function TypingTest() {
  const [minutes, setMinutes] = useState("1"), [difficulty, setDifficulty] = useState<Difficulty>("Easy"), [alternate, setAlternate] = useState(0);
  const [session, setSession] = useState(newTypingSession), live = useRef(session), composing = useRef(false);
  const [draft, setDraft] = useState<string | null>(null);
  const viewport = useRef<HTMLDivElement>(null), cursor = useRef<HTMLSpanElement>(null);
  const passage = typingPassage(difficulty, alternate), duration = Number(minutes) * 60000;
  function update(next: typeof session) { live.current = next; setSession(next); }
  function restart() { composing.current = false; setDraft(null); update(newTypingSession()); }
  useEffect(() => {
    if (session.started === null || session.finished) return;
    const id = setInterval(() => {
      const next = tickTyping(live.current, clockNow(), duration);
      live.current = next; setSession(next);
    }, 100);
    return () => clearInterval(id);
  }, [session.started, session.finished, duration]);
  useLayoutEffect(() => {
    const box = viewport.current;
    if (!box) return;
    function reveal() {
      if (!box || !cursor.current) return;
      const bounds = box.getBoundingClientRect(), current = cursor.current.getBoundingClientRect();
      const lineHeight = parseFloat(getComputedStyle(box).lineHeight);
      const line = Math.floor((current.top - bounds.top + box.scrollTop) / lineHeight);
      const first = Math.round(box.scrollTop / lineHeight);
      if (line < first) box.scrollTop = line * lineHeight;
      else if (line >= first + 3) box.scrollTop = (line - 2) * lineHeight;
    }
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(box);
    return () => observer.disconnect();
  }, [session.input, passage]);
  function enter(value: string) { update(enterTyping(live.current, value, passage, clockNow(), duration)); }
  const score = typingScore(session, passage), typed = Array.from(session.input), chars = Array.from(passage);
  return <>
    <Panel title="Test settings">
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented label="Duration (minutes)" value={minutes} options={["1", "3", "5"]} onChange={v => { setMinutes(v); restart(); }} />
        <Segmented label="Difficulty" value={difficulty} options={["Easy", "Medium", "Hard"]} onChange={v => { setDifficulty(v as Difficulty); setAlternate(0); restart(); }} />
      </div>
      <div className="flex flex-wrap gap-2"><button className={button} onClick={restart}>Restart</button>
        <button className={button} onClick={() => { setAlternate(n => n + 1); restart(); }}>Change Text</button></div>
    </Panel>
    <Panel>
      <div className="flex flex-wrap items-center justify-end gap-3"><span className="text-sm font-medium">Time remaining</span>
        <output className="rounded-lg bg-selected px-4 py-2 font-mono text-3xl font-bold tabular-nums text-accent" aria-label="Time remaining">{countdown(duration - session.elapsed)}</output></div>
      <div className="rounded-lg border bg-background p-4 @container"><div ref={viewport} className="h-[6.75rem] overflow-hidden text-xl leading-[2.25rem] whitespace-pre-wrap @xl:h-[11.25rem] @xl:text-[2.5rem] @xl:leading-[3.75rem]" aria-label="Reference passage">
        {chars.map((c, i) => <span key={i} ref={i === typed.length ? cursor : undefined}
          className={i < typed.length ? typed[i] === c ? "text-success" : "bg-error/20 text-error underline" : i === typed.length ? "bg-selected underline" : ""}>{c}</span>)}
        {typed.length === chars.length && <span ref={cursor} aria-hidden="true">{"\u200b"}</span>}
      </div></div>
      <textarea aria-label="Type the passage" placeholder="TYPE HERE" className={field + " min-h-28 text-xl leading-8"} value={draft ?? session.input}
        disabled={session.finished} spellCheck={false} autoComplete="off" onPaste={e => e.preventDefault()} onDrop={e => e.preventDefault()}
        onCompositionStart={() => { composing.current = true; }}
        onCompositionEnd={e => { composing.current = false; setDraft(null); enter(e.currentTarget.value); }}
        onChange={e => { if (composing.current) setDraft(e.target.value); else enter(e.target.value); }} />
      <p role="status">{session.finished ? "Test finished." : session.started === null ? "The timer starts when you type." : "Test in progress."}</p>
    </Panel>
    <Panel title="Results">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Object.entries({ "Net WPM": score.net.toFixed(1), "Raw WPM": score.raw.toFixed(1),
          Accuracy: score.accuracy.toFixed(1) + "%", "Correct characters": score.correct, "Incorrect characters": score.incorrect, "Entry errors": session.errors, "Completed words": score.words }).map(([label, value]) =>
          <div key={label} className="rounded-lg border p-3"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="text-xl font-semibold tabular-nums">{value}</dd></div>)}
      </dl>
    </Panel>
  </>;
}
