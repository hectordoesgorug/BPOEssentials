import { test, expect } from "vitest";
import { boundary, resetDue, idle, tick, type Timer } from "./productivity";
import { settings, fresh } from "./records";

test("missed resets clear once and preserve tasks", () => {
  const list = { ...fresh(), dailyEnabled: true, name: "work", resetTime: "04:00", lastReset: boundary("04:00", new Date(2026, 1, 10, 5)), tasks: [{ id: "a", text: "start", completed: true }] };
  expect(resetDue(list, new Date(2026, 1, 11, 3, 59))).toBe(list);
  const due = resetDue(list, new Date(2026, 1, 13, 4));
  expect(due.tasks[0].completed).toBe(false);
  expect(resetDue(due, new Date(2026, 1, 13, 5))).toBe(due);
  expect(resetDue(due, new Date(2026, 1, 12, 5))).toBe(due);
});
test("late return counts one focus and auto-starts at wake, fourth leads to long break", () => {
  const config = { ...settings().timer, autoTransition: true };
  let t: Timer = { ...idle, phase: "focus", deadline: 10 };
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
