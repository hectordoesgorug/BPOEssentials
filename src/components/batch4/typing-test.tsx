"use client";
import { useEffect, useRef, useState } from "react";
import { enterTyping, newTypingSession, tickTyping, typingPassage, typingScore, type Difficulty } from "@/lib/typing-test";
import { button, field, Panel, Select } from "./shared";

function clockNow() { return performance.now(); }
export function TypingTest() {
  const [minutes, setMinutes] = useState("1"), [difficulty, setDifficulty] = useState<Difficulty>("Easy"), [alternate, setAlternate] = useState(0);
  const [session, setSession] = useState(newTypingSession), live = useRef(session), composing = useRef(false);
  const [draft, setDraft] = useState<string | null>(null);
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
  function enter(value: string) { update(enterTyping(live.current, value, passage, clockNow(), duration)); }
  const score = typingScore(session, passage), typed = Array.from(session.input);
  return <>
    <Panel title="Test settings">
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Duration (minutes)" value={minutes} options={["1", "3", "5"]} onChange={v => { setMinutes(v); restart(); }} />
        <Select label="Difficulty" value={difficulty} options={["Easy", "Medium", "Hard"]} onChange={v => { setDifficulty(v as Difficulty); setAlternate(0); restart(); }} />
      </div>
      <div className="flex flex-wrap gap-2"><button className={button} onClick={restart}>Restart</button>
        <button className={button} onClick={() => { setAlternate(n => n + 1); restart(); }}>Alternate passage</button></div>
    </Panel>
    <Panel title="Passage">
      <div className="max-h-80 overflow-auto rounded-lg border bg-background p-4 text-lg leading-8 whitespace-pre-wrap" aria-label="Reference passage">
        {Array.from(passage).map((c, i) => <span key={i} className={i < typed.length ? typed[i] === c ? "text-success" : "bg-error/20 text-error underline" : i === typed.length ? "bg-selected underline" : ""}>{c}</span>)}
      </div>
      <label className="grid gap-2 font-medium">Type the passage
        <textarea className={field + " min-h-28"} value={draft ?? session.input} disabled={session.finished} spellCheck={false} autoComplete="off"
          onPaste={e => e.preventDefault()} onDrop={e => e.preventDefault()}
          onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={e => { composing.current = false; setDraft(null); enter(e.currentTarget.value); }}
          onChange={e => { if (composing.current) setDraft(e.target.value); else enter(e.target.value); }} />
      </label>
      <p role="status">{session.finished ? "Test finished." : session.started === null ? "The timer starts when you type." : "Test in progress."}</p>
    </Panel>
    <Panel title="Results">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Object.entries({ "Time remaining": Math.ceil((duration - session.elapsed) / 1000) + " s", "Net WPM": score.net.toFixed(1), "Raw WPM": score.raw.toFixed(1),
          Accuracy: score.accuracy.toFixed(1) + "%", "Correct characters": score.correct, "Incorrect characters": score.incorrect, "Entry errors": session.errors, "Completed words": score.words }).map(([label, value]) =>
          <div key={label} className="rounded-lg border p-3"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="text-xl font-semibold tabular-nums">{value}</dd></div>)}
      </dl>
    </Panel>
  </>;
}
