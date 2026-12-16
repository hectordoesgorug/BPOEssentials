import { locationZone, type Schedule } from "./records";

export const minute = 60000;
export function isoDay(ms: number) { return new Date(ms).toISOString().slice(0, 10); }
export function wall(date: string, time = "00:00") {
  const ms = Date.parse(date + "T" + time + ":00Z");
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 16) !== date + "T" + time)
    throw Error("Enter a valid date and time.");
  return ms;
}
export function zoneDate(date: string) {
  if (!/^20\d\d-\d\d-\d\d$/.test(date)) throw Error("Choose a date in 2000–2099.");
  return wall(date);
}
const formatters = new Map<string, Intl.DateTimeFormat>();
export function local(ms: number, zone: string) {
  let fmt = formatters.get(zone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-GB", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    formatters.set(zone, fmt);
  }
  const parts = Object.fromEntries(fmt.formatToParts(ms).map(p => [p.type, p.value]));
  const date = [parts.year, parts.month, parts.day].join("-");
  const time = parts.hour + ":" + parts.minute;
  const stamp = wall(date, time);
  const instantMinute = Math.floor(ms / minute) * minute;
  return { date, time, offset: (stamp - instantMinute) / minute, weekday: new Date(stamp).getUTCDay() || 7 };
}
export function signed(minutes: number) {
  const n = Math.abs(minutes);
  return (minutes < 0 ? "−" : "+") + String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
}
export function relativeOffset(minutes: number) {
  if (minutes === 0) return "Same time zone offset as you";
  const amount = Math.abs(minutes), hours = Math.floor(amount / 60), rest = amount % 60;
  const units = [hours ? `${hours} hour${hours === 1 ? "" : "s"}` : "", rest ? `${rest} minute${rest === 1 ? "" : "s"}` : ""].filter(Boolean).join(" ");
  return `${units} ${minutes < 0 ? "behind you" : "ahead of you"}`;
}
export function reading(ms: number, zone: string, twelve = false) {
  const { date, time, offset } = local(ms, zone);
  const h = Number(time.slice(0, 2));
  const label = twelve ? (h % 12 || 12) + time.slice(2) + (h < 12 ? " AM" : " PM") : time;
  return date + " " + label + " UTC" + signed(offset);
}

// The bounded scan also covers skipped dates and non-hour transitions.
export function instants(date: string, time: string, zone: string, native = true) {
  zoneDate(date);
  const stamp = wall(date, time);
  const matches: number[] = [];
  if (native && typeof Temporal !== "undefined" && Temporal.ZonedDateTime) {
    for (const disambiguation of ["earlier", "later"] as const) {
      const ms = Temporal.ZonedDateTime.from(date + "T" + time + "[" + zone + "]", { disambiguation }).epochMilliseconds;
      const check = local(ms, zone);
      if (check.date === date && check.time === time && !matches.includes(ms)) matches.push(ms);
    }
  } else {
    for (let i = -840; i <= 840; i++) {
      const ms = stamp + i * minute;
      if (local(ms, zone).offset === -i) matches.push(ms);
    }
  }
  return matches;
}

export function period(schedule: Schedule, point: ReturnType<typeof local>) {
  const { start, end, days } = schedule;
  const { time, weekday } = point;
  const overnight = start > end;
  const owner = overnight && time < end ? (weekday === 1 ? 7 : weekday - 1) : weekday;
  if (days.includes(owner) && (overnight ? time >= start || time < end : time >= start && time < end)) return "Work";
  return time >= "22:00" || time < "07:00" ? "Sleep" : "Off";
}
export function timetable(date: string, schedules: Schedule[], step: number, duration: number) {
  const stamp = zoneDate(date);
  if (!schedules.length) return [];
  const zones = schedules.map(s => locationZone(s.location));
  const starts: number[] = [];
  for (let i = -840; i < 1440 + 840; i++) {
    const ms = stamp + i * minute;
    if (local(ms, zones[0]).date === date) starts.push(ms);
  }
  if (!starts.length) throw Error("This date was skipped at the reference location.");
  // A prefix count of unavailable minutes makes every whole-meeting check constant time.
  const first = starts[0];
  const tracks = schedules.map((schedule, index) => {
    const off = [0];
    const kinds: string[] = [];
    for (let i = 0; i <= (starts.at(-1)! - first) / minute + Math.max(step, duration); i++) {
      const kind = period(schedule, local(first + i * minute, zones[index]));
      kinds.push(kind);
      off.push(off[i] + Number(kind !== "Work"));
    }
    return { off, kinds };
  });
  return starts.filter((_, i) => i % step === 0).map(ms => {
    const i = (ms - first) / minute;
    return {
      ms, fits: tracks.every(({ off }) => off[i + duration] === off[i]),
      cells: tracks.map(({ kinds }, j) => ({ text: reading(ms, zones[j]), kind: [...new Set(kinds.slice(i, i + step))].join(" / ") }))
    };
  });
}

function fold(line: string) {
  const encoder = new TextEncoder();
  let result = "", length = 0;
  for (const point of line) {
    const size = encoder.encode(point).length;
    if (length + size > 75) {
      result += "\r\n ";
      length = 1;
    }
    result += point;
    length += size;
  }
  return result;
}
export function calendar(ms: number, duration: number, description: string) {
  if ([...description].some(c => c !== "\r" && c !== "\n" && (c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127))) throw Error("Unsupported calendar text.");
  const escape = description.replace(/[\\,;]/g, "\\$&").replace(/\r\n?|\n/g, "\\n");
  const utc = (n: number) => new Date(n).toISOString().replace(/[-:]/g, "").replace(/\.\d+Z/, "Z");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BPO Essentials//Meeting Planner//EN", "BEGIN:VEVENT",
    "UID:" + crypto.randomUUID(), "DTSTAMP:" + utc(Date.now()), "DTSTART:" + utc(ms), "DTEND:" + utc(ms + duration * minute),
    "SUMMARY:Meeting", "DESCRIPTION:" + escape, "END:VEVENT", "END:VCALENDAR", ""].map(fold).join("\r\n");
}
