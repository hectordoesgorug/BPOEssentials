import type { Checklist, Settings } from "./records";
export const phases = { countdown: "Countdown", focus: "Pomodoro focus", shortBreak: "Short Break", longBreak: "Long Break", workplace: "Lunch" };
export type Phase = keyof typeof phases;
export type TimerMode = "countdown" | "pomodoro" | "shortBreak" | "longBreak" | "lunch";
export type Timer = { mode: TimerMode; phase: Phase; completed: number; deadline: number; paused: number; duration: number; message: string };
export const idle: Timer = { mode: "countdown", phase: "countdown", completed: 0, deadline: 0, paused: 0, duration: 0, message: "" };
export function timerProgress(t: Timer, at: number, fallbackDuration: number) {
  if (t.message && !t.deadline && !t.paused) return 100;
  const duration = t.duration || fallbackDuration;
  if (duration <= 0) return 0;
  const remaining = t.deadline ? Math.max(0, t.deadline - at) : t.paused || fallbackDuration;
  return Math.max(0, Math.min(100, Math.round((duration - remaining) / duration * 100)));
}
export function tick(t: Timer, at: number, settings: Settings["timer"]): Timer {
  if (!t.deadline || t.deadline > at) return t;
  if (t.mode !== "pomodoro") return { ...t, deadline: 0, paused: 0, duration: settings[t.phase] * 60000, message: phases[t.phase] + " complete." };
  const completed = t.completed + Number(t.phase === "focus");
  const phase = t.phase === "focus" ? (completed === 4 ? "longBreak" : "shortBreak") :
    t.phase === "shortBreak" || t.phase === "longBreak" ? "focus" : t.phase;
  const auto = phase !== t.phase && settings.autoTransition;
  return {
    ...t, phase, completed: t.phase === "longBreak" ? 0 : completed, deadline: auto ? at + settings[phase] * 60000 : 0,
    duration: settings[phase] * 60000,
    paused: 0, message: phases[t.phase] + " complete."
  };
}
export function boundary(time: string, now = new Date()) {
  const [h, m] = time.split(":").map(Number);
  for (let ago = 0; ago < 3; ago++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ago);
    const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
    // Date chooses the earlier repeated time. Walk back to the gap edge if it skipped ahead.
    if (at.getHours() !== h || at.getMinutes() !== m) {
      while (true) {
        const previous = new Date(at.getTime() - 60000);
        if (previous.getDate() !== day.getDate() || previous.getHours() * 60 + previous.getMinutes() < h * 60 + m) break;
        at.setTime(previous.getTime());
      }
    }
    if (at <= now) {
      const pad = (n: number) => String(n).padStart(2, "0");
      return { date: day.getFullYear() + "-" + pad(day.getMonth() + 1) + "-" + pad(day.getDate()), instant: at.toISOString() };
    }
  }
  throw Error("Cannot determine the local reset time.");
}
export function resetDue(list: Checklist, now = new Date()) {
  if (!list.dailyEnabled || !list.lastReset) return list;
  const next = boundary(list.resetTime, now);
  if (next.date <= list.lastReset.date || Date.parse(next.instant) <= Date.parse(list.lastReset.instant)) return list;
  return { ...list, lastReset: next, tasks: list.tasks.map(task => ({ ...task, completed: false })) };
}
