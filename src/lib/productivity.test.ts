import { test, expect } from "vitest";
import { boundary, resetDue, idle, tick, timerProgress, type Timer } from "./productivity";
import { settings, fresh } from "./records";

test("missed resets clear once and preserve tasks", () => {
  const list = { ...fresh(), dailyEnabled: true, name: "work", resetTime: "04:00", lastReset: boundary("04:00", new Date(2026, 1, 10, 5)), tasks: [{ id: "a", text: "start", completed: true }] };
  expect(resetDue(list, new Date(2026, 1, 11, 3, 59))).toBe(list);
  const due = resetDue(list, new Date(2026, 1, 13, 4));
  expect(due.tasks[0].completed).toBe(false);
  expect(resetDue(due, new Date(2026, 1, 13, 5))).toBe(due);
  expect(resetDue(due, new Date(2026, 1, 12, 5))).toBe(due);
});
test("daily reset changes recurring tasks and keeps one-off task completion unchanged", () => {
  const list = {
    ...fresh(), dailyEnabled: true, name: "work", resetTime: "04:00",
    lastReset: boundary("04:00", new Date(2026, 1, 10, 5)),
    tasks: [{ id: "a", text: "recurring", completed: true }],
    oneOffTasks: [{ id: "b", text: "one-off", completed: true }],
  };
  const due = resetDue(list, new Date(2026, 1, 11, 5));
  expect(due.tasks[0].completed).toBe(false);
  expect(due.oneOffTasks).toEqual(list.oneOffTasks);
});
test("late return counts one focus and auto-starts at wake, fourth leads to long break", () => {
  const config = { ...settings().timer, autoTransition: true };
  let t: Timer = { ...idle, mode: "pomodoro", phase: "focus", deadline: 10 };
  for (let n = 1; n <= 4; n++) {
    const at = t.deadline + 99999999;
    t = tick(t, at, config);
    expect(t.completed).toBe(n);
    expect(t.phase).toBe(n === 4 ? "longBreak" : "shortBreak");
    expect(t.deadline).toBe(at + (n === 4 ? 15 : 5) * 60000);
    expect(tick(t, at, config)).toBe(t);
    t = tick(t, t.deadline, config);
  }
  expect(t.completed).toBe(0);
  expect(t.phase).toBe("focus");
  expect(tick(t, t.deadline, settings().timer).deadline).toBe(0);
});
test("standalone breaks complete without advancing Pomodoro cycle state", () => {
  const config = { ...settings().timer, autoTransition: true };
  const timer: Timer = { ...idle, mode: "shortBreak", phase: "shortBreak", completed: 3, deadline: 10 };
  expect(tick(timer, 10, config)).toMatchObject({ mode: "shortBreak", phase: "shortBreak", completed: 3, deadline: 0, message: "Short Break complete." });
});
test("new installations use 60 minutes for Lunch", () => {
  expect(settings().timer).toMatchObject({ countdown: 15, focus: 25, shortBreak: 5, longBreak: 15, workplace: 60 });
});
test("timer progress derives from duration, deadline and paused remainder", () => {
  const running: Timer = { ...idle, phase: "focus", deadline: 60_000, duration: 60_000 };
  expect(timerProgress(running, 0, 60_000)).toBe(0);
  expect(timerProgress(running, 15_000, 60_000)).toBe(25);
  const paused = { ...running, deadline: 0, paused: 45_000 };
  expect(timerProgress(paused, 90_000, 60_000)).toBe(25);
  const resumed = { ...paused, deadline: 105_000, paused: 0 };
  expect(timerProgress(resumed, 60_000, 60_000)).toBe(25);
  const done = { ...idle, phase: "shortBreak" as const, duration: 300_000, message: "Pomodoro focus complete." };
  expect(timerProgress(done, 300_000, 300_000)).toBe(100);
  const next = { ...done, deadline: 600_000, duration: 300_000 };
  expect(timerProgress(next, 300_000, 300_000)).toBe(0);
});
