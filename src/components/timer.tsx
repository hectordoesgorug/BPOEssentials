"use client";
import Link from "next/link";
import { createContext, useContext, useState, useRef, useEffect, useEffectEvent, type ReactNode } from "react";
import { idle, tick, phases, timerProgress, type Phase, type TimerMode } from "@/lib/productivity";
import { usePreferences } from "./preferences";
import { Panel } from "./workbench";
import { segmentGroup, segmentBase, segmentSelected, segmentIdle } from "./segmented";

function useClock() {
  const { state } = usePreferences();
  const [timer, set] = useState(idle), [now, clock] = useState(0);
  const audio = useRef<AudioContext | null>(null);
  const [warning, warn] = useState("");
  const settings = state.timer;
  const active = !!timer.deadline;
  useEffect(() => {
    const resetTool = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== "focus-break-timer") return;
      set(idle); warn("");
      if (audio.current) { void audio.current.close(); audio.current = null; }
    };
    window.addEventListener("bpo-tool-reset", resetTool);
    return () => window.removeEventListener("bpo-tool-reset", resetTool);
  }, []);
  function enable() {
    try {
      const ctx = audio.current ??= new AudioContext();
      void ctx.resume().catch(() => warn("Audio is blocked."));
    } catch { warn("Audio is unavailable."); }
  }
  const advance = useEffectEvent(() => {
    const at = Date.now();
    clock(at);
    const next = tick(timer, at, settings);
    if (next === timer) return;
    set(next);
    if (settings.sound) {
      const ctx = audio.current;
      if (!ctx || ctx.state !== "running") return warn("Sound was blocked. Check browser audio permissions.");
      const tone = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0.08;
      tone.connect(gain).connect(ctx.destination);
      tone.start();
      tone.stop(ctx.currentTime + 0.45);
    }
  });
  useEffect(() => () => {
    void audio.current?.close();
    audio.current = null;
  }, []);
  useEffect(() => {
    if (!active) return;
    const run = () => advance();
    const id = setInterval(run, 500);
    document.addEventListener("visibilitychange", run);
    window.addEventListener("pageshow", run);
    window.addEventListener("focus", run);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", run);
      window.removeEventListener("pageshow", run);
      window.removeEventListener("focus", run);
    };
  }, [active]);
  const configured = settings[timer.phase] * 60000;
  const ms = active ? Math.max(0, timer.deadline - now) : timer.paused || configured;
  const progress = timerProgress(timer, now, configured);
  const seconds = Math.ceil(ms / 1000);
  const display = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  function start() {
    if (settings.sound) enable();
    const at = Date.now();
    clock(at);
    warn("");
    set({ ...timer, deadline: at + ms, paused: 0, duration: timer.paused ? timer.duration : ms, message: "" });
  }
  function pause() {
    const at = Date.now();
    if (at >= timer.deadline) {
      set(tick(timer, at, settings));
      clock(at);
      return;
    }
    set({ ...timer, paused: timer.deadline - at, deadline: 0 });
  }
  function reset(mode: TimerMode) {
    if ((active || timer.paused) && !confirm("Reset the current timer and cycle?")) return;
    const phase = mode === "pomodoro" ? "focus" : mode === "lunch" ? "workplace" : mode;
    set({ ...idle, mode, phase });
    warn("");
  }
  return { timer, active, display, progress, start, pause, reset, warning, enable };
}
const Context = createContext<ReturnType<typeof useClock> | null>(null);
export function TimerProvider({ children }: { children: ReactNode }) {
  const clock = useClock();
  return <Context value={clock}>{children}</Context>;
}
export function TimerBadge() {
  const { timer, display, active } = useContext(Context)!;
  return active || timer.paused || timer.message ? <Link className="rounded-lg bg-selected px-3 py-2 text-sm text-accent tabular-nums" href="/tools/focus-break-timer">
    {active || timer.paused ? phases[timer.phase] + " " + display + (timer.paused ? " paused" : "") : timer.message}
  </Link> : null;
}
export function TimerTool() {
  const { timer, display, progress, active, start, pause, reset, warning, enable } = useContext(Context)!;
  const { state, save } = usePreferences();
  const settings = state.timer;
  const change = (patch: Partial<typeof settings>) => save({ action: "settings", change: s => ({ ...s, timer: { ...s.timer, ...patch } }) });
  return <Panel>
    <div role="group" aria-label="Timer mode" className={segmentGroup}>
      {(["countdown", "pomodoro", "shortBreak", "longBreak", "lunch"] as const).map(mode =>
        <button key={mode} className={segmentBase + " " + (mode === timer.mode ? segmentSelected : segmentIdle)} aria-pressed={mode === timer.mode} onClick={() => reset(mode)}>
          {mode === "pomodoro" ? "Pomodoro" : mode === "lunch" ? "Lunch" : phases[mode]}
        </button>)}
    </div>
    <div className="summary text-center">
      <h2>{phases[timer.phase]}</h2>
      <div role="timer" className="text-5xl font-semibold">{display}</div>
      <div className="mx-auto mt-4 w-full max-w-2xl">
        <div className="mb-1 flex justify-between text-sm"><span>Phase progress</span><span>{progress}% complete</span></div>
        <progress className="limit-progress" aria-label="Current phase progress" value={progress} max={100} />
      </div>
      {active && <p>Finishes {new Date(timer.deadline).toLocaleString()}</p>}
      {timer.paused > 0 && <p>Paused</p>}
      <p role="status">{timer.message} {warning}</p>
      {timer.mode === "pomodoro" && <p>{timer.completed} of 4 focus sessions complete</p>}
    </div>
    <div className="actions justify-center">
      <button className="primary" onClick={active ? pause : start}>
        {active ? "Pause" : timer.paused ? "Resume" : "Start"}
      </button>
      <button onClick={() => reset(timer.mode)}>Reset timer</button>
    </div>
    <h2>Durations in minutes</h2>
    <div className="fields">
      {(Object.keys(phases) as Phase[]).map(k => <label key={k}>{phases[k]}
        <input
          type="number"
          min="1"
          max="180"
          key={settings[k]}
          defaultValue={settings[k]}
          onBlur={e => {
            const input = e.currentTarget;
            if (!input.value || !input.checkValidity()) {
              input.value = String(settings[k]);
              return;
            }
            if (input.valueAsNumber !== settings[k]) void change({ [k]: input.valueAsNumber }).then(ok => { if (!ok) input.value = String(settings[k]); });
          }} />
      </label>)}
    </div>
    <label className="check">
      <input
        type="checkbox"
        checked={settings.sound}
        onChange={e => {
          if (e.target.checked) enable();
          void change({ sound: e.target.checked });
        }} />Completion sound</label>
    <label className="check">
      <input type="checkbox" checked={settings.autoTransition} onChange={e => void change({ autoTransition: e.target.checked })} />Start next Pomodoro phase automatically</label>
    <small>Changes apply on the next start. A suspended tab may alert late or silently. Only the current phase completes on return. Reloading or closing this tab stops the timer.</small>
  </Panel>;
}
