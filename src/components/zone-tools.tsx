"use client";
import { ClearButton } from "@/components/clear-button";

import { useEffect, useMemo, useState } from "react";
import { cities } from "@/lib/clock";
import { locationZone, type Settings } from "@/lib/records";
import { zoneDate, instants, isoDay, local, minute, reading, signed, timetable, calendar, wall } from "@/lib/zones";
import { usePreferences } from "./preferences";
import { Panel, Copy, Days, attempt, download } from "./workbench";

function title(id: string) {
  return cities.find(c => "city:" + c.id === id)?.name ?? locationZone(id);
}
function time12(ms: number, zone: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit", hourCycle: "h12" }).format(ms);
}
function repeatedStarts(rows: { ms: number }[], zones: string[]) {
  const labels = new Map<string, Map<number, string>>();
  for (const zone of zones) {
    const seen = new Map<string, number>();
    const repeated = new Map<number, string>();
    for (const { ms } of rows) {
      const point = local(ms, zone);
      const key = point.date + " " + point.time;
      const first = seen.get(key);
      if (first !== undefined) {
        repeated.set(first, "first occurrence");
        repeated.set(ms, "second occurrence");
      } else seen.set(key, ms);
    }
    labels.set(zone, repeated);
  }
  return labels;
}
function useCurrentMinute() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const update = () => setNow(Math.floor(Date.now() / minute) * minute);
    update();
    const id = window.setInterval(update, 60000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}
export function orderedLocations(ids: string[], instant: number) {
  return ids.map(id => ({ id, offset: local(instant, locationZone(id)).offset, label: title(id) }))
    .sort((a, b) => a.offset - b.offset || a.label.localeCompare(b.label, "en") || a.id.localeCompare(b.id, "en"));
}
function Place({ used, add, label, instant }: { used: string[]; add: (id: string) => void; label: string; instant: number | null }) {
  const [q, search] = useState("");
  const { snapshot } = usePreferences();
  // Zone lists vary by browser and server ICU version. Populate them after hydration.
  const ready = snapshot !== null;
  const options = useMemo(() => [...cities.map(c => "city:" + c.id), ...["UTC", ...(ready && Intl.supportedValuesOf ? Intl.supportedValuesOf("timeZone") : [])].map(z => "zone:" + z)], [ready]);
  const ordered = useMemo(() => instant === null ? [] : orderedLocations(options, instant), [options, instant]);
  const matches = ordered.filter(({id}) => !used.includes(id) && (title(id) + " " + locationZone(id)).replaceAll("_", " ").toLowerCase().includes(q.trim().replaceAll("_", " ").toLowerCase()));
  return <div className="fields">
    <label>Find city or time zone<input type="search" value={q} onChange={e => search(e.target.value)} /></label>
    <label>{label}
      <select value="" disabled={!matches.length || used.length >= 20} onChange={e => {
        add(e.target.value);
        search("");
      }}>
        <option value="" disabled>
          {used.length >= 20 ? "20 locations selected" : matches.length ? "Choose location" : "No matches"}
        </option>
        {matches.map(({id, offset}) => <option key={id} value={id}>{title(id)}{id.startsWith("city:") ? " · " + locationZone(id) : ""} · UTC{signed(offset)}</option>)}
      </select>
    </label>
  </div>;
}
function DateInput({ date, set }: { date: string; set: (value: string) => void }) {
  return <label>Date
    <input type="date" min="2000-01-01" max="2099-12-31" value={date} onChange={e => set(e.target.value)} />
  </label>;
}
export function Converter() {
  const { state, save, snapshot } = usePreferences();
  const { source, destinations, format } = state.converter;
  const now = useCurrentMinute();
  const [date, setDate] = useState(""), [time, setTime] = useState("12:00"), [choice, choose] = useState("");
  function update(patch: Partial<Settings["converter"]>) {
    void save({ action: "settings", change: s => ({ ...s, converter: { ...s.converter, ...patch } }) });
  }
  const resolved = useMemo(() => attempt(() => source && date && time ? instants(date, time, locationZone(source)) : []), [source, date, time]);
  const choices = resolved.value ?? [];
  const ms = choices.length === 1 ? choices[0] : choices.find(n => String(n) === choice);
  const cards = ms === undefined || !source ? [] : [source, ...destinations].map(id => {
    const zone = locationZone(id), v = local(ms, zone);
    const delta = (wall(v.date) - wall(date)) / 86400000;
    const day = delta === 0 ? "Same day" : delta === 1 ? "Next day" : delta === -1 ? "Previous day" : delta + " days";
    const difference = v.offset - local(ms, locationZone(source)).offset;
    const line = title(id) + " · " + reading(ms, zone, format === "12h") + (id === source ? " (reference time)" : " · " + day + " · difference " + signed(difference));
    return { id, date: v.date, time: reading(ms, zone, format === "12h").split(" ").slice(1, format === "12h" ? 3 : 2).join(" "), offset: v.offset, day, difference, line };
  });
  return <Panel>
    <fieldset className="grid gap-4" disabled={!snapshot}>
      <Place
        instant={ms ?? now}
        used={source ? [source, ...destinations] : destinations}
        label={source ? "Add destination" : "Choose reference"}
        add={id => {
          choose("");
          update(source ? { destinations: [...destinations, id] } : { source: id });
        }} />
      {source && <div className="actions">
        <strong>Reference location · {title(source)}</strong>
        <button onClick={() => {
          choose("");
          update({ source: null });
        }}>Change reference</button>
      </div>}
      {destinations.map(id => <div className="actions" key={id}>{title(id)}
        <button
          onClick={() => {
            choose("");
            update({ source: id, destinations: source ? destinations.map(d => d === id ? source : d) : destinations.filter(d => d !== id) });
          }}>Use as reference</button>
        <button onClick={() => update({ destinations: destinations.filter(v => v !== id) })}>Remove {title(id)}</button>
      </div>)}
      <div className="fields">
        <button type="button" className="tool-field self-end" disabled={!source} onClick={() => {
          if (!source) return;
          const now = Math.floor(Date.now() / minute) * minute;
          const current = local(now, locationZone(source));
          setDate(current.date);
          setTime(current.time);
          const occurrences = instants(current.date, current.time, locationZone(source));
          choose(occurrences.length > 1 ? String(now) : "");
        }}>Now</button>
        <DateInput date={date} set={v => {
          choose("");
          setDate(v);
        }} />
        <label>Reference time
          <input type="time" value={time} onChange={e => {
            choose("");
            setTime(e.target.value);
          }} />
        </label>
        <label>Display
          <select value={format} onChange={e => update({ format: e.target.value === "12h" ? "12h" : "24h" })}><option>12h</option><option>24h</option>
          </select>
        </label>
      </div>
    </fieldset>
    {resolved.error ? <p role="alert">{resolved.error}</p> : source && time && date && !choices.length ? <p role="alert">This local time does not exist. Choose another time.</p> : null}
    {choices.length > 1 && source && <label>Repeated time — choose occurrence
      <select value={choice} onChange={e => choose(e.target.value)}>
        <option value="">Choose offset</option>
        {choices.map(n => <option key={n} value={n}>{reading(n, locationZone(source))} · {new Date(n).toISOString()}</option>)}
      </select>
    </label>}
    {!destinations.length && <small>Select a reference location and add destinations to compare local times.</small>}
    <div className="@container"><div className="grid gap-3 @md:grid-cols-2 @3xl:grid-cols-3">{cards.map(card => <section key={card.id} className={"min-w-0 rounded-xl border p-4 " + (card.id === source ? "border-accent bg-selected" : "bg-background")}>
      <h2 className="font-semibold">{title(card.id)}{card.id === source && " · Reference"}</h2>
      <div className="mt-2 grid gap-1 text-sm"><div>Date · {card.date}</div><div>Time · {card.time}</div><div>UTC{signed(card.offset)}</div>
        <div>{card.day} · difference {signed(card.difference)}</div></div><div className="actions mt-2"><Copy value={card.line} /></div>
    </section>)}</div></div>
    <div className="actions">
      <Copy label="Copy all" value={cards.map(card => card.line).join("\n")} />
      <ClearButton description={"Clear the reference location, date and time. Keep destinations and display settings."} onClick={() => {
        choose("");
        setDate("");
        setTime("");
      }}>Clear date and time</ClearButton>
    </div>
  </Panel>;
}

export function Planner() {
  const { state, save, snapshot } = usePreferences();
  const { locations, intervalMinutes: step, durationMinutes: duration } = state.planner;
  const [date, setDate] = useState(""), [slot, select] = useState<number>(), [message, report] = useState("");
  const now = useCurrentMinute();
  const reference = locations[0]?.location;
  const sortingInstant = useMemo(() => {
    if (!date || !reference) return now;
    try { return instants(date, "00:00", locationZone(reference))[0] ?? now; } catch { return now; }
  }, [date, reference, now]);
  const [draft, edit] = useState<string>();
  const length = draft ?? String(duration);
  const valid = /^\d+$/.test(length) && Number(length) >= 1 && Number(length) <= 1440;
  function update(patch: Partial<Settings["planner"]>) {
    select(undefined);report("");
    void save({ action: "settings", change: s => ({ ...s, planner: { ...s.planner, ...patch } }) });
  }
  function move(delta: number) {
    const result = attempt(() => isoDay(zoneDate(date) + delta * 86400000)).value;
    if (result?.startsWith("20")) setDate(result);
  }
  const table = useMemo(() => attempt(() => date ? timetable(date, locations, step, duration) : []), [locations, step, duration, date]);
  const repeated = useMemo(() => repeatedStarts(table.value ?? [], locations.map(s => locationZone(s.location))), [table, locations]);
  const selected = draft === undefined && table.value?.find(row => row.ms === slot);
  const summary = selected ? locations.map(({ location: id }) => title(id) + ": " + reading(selected.ms, locationZone(id)) + " – " + reading(selected.ms + duration * minute, locationZone(id))).join("\n") + "\nDuration: " + duration + " minutes" : "";
  return <>
    <Panel>
      <fieldset disabled={!snapshot} className="grid gap-4">
        <Place
          instant={sortingInstant}
          used={locations.map(s => s.location)}
          label={locations.length ? "Add participant" : "Reference location"}
          add={location => update({ locations: [...locations, { location, start: "09:00", end: "17:00", days: [1, 2, 3, 4, 5] }] })} />
        {locations.map((s, i) => {
          const change = (patch: Partial<typeof s>) => update({ locations: locations.map(v => v === s ? { ...v, ...patch } : v) });
          return <details key={s.location} className="border-t pt-3">
            <summary className="cursor-pointer py-2">
              {i ? "Participant" : "Reference"} · {title(s.location)} · {s.start}–{s.end}
            </summary>
            <div className="grid gap-3">
              <Days days={s.days} change={days => change({ days })} />
              <div className="fields">
                {(["start", "end"] as const).map(k => <label key={k}>Work {k}
                  <input
                    type="time"
                    defaultValue={s[k]}
                    key={s[k] + k}
                    onBlur={e => { if (!e.target.value || e.target.value === (k==="start"?s.end:s.start)) { e.target.value=s[k]; report("Choose distinct work start and end times."); }
                      else if (e.target.value !== s[k]) change({ [k]: e.target.value }); }} />
                </label>)}
              </div>
              <div className="actions">
                {i > 0 && <button onClick={() => update({ locations: [s, ...locations.filter(v => v !== s)] })}>Make reference</button>}
                <button onClick={() => update({ locations: locations.filter(v => v !== s) })}>Remove {title(s.location)}</button>
              </div>
            </div>
          </details>;
        })}
        <div className="fields">
          <DateInput date={date} set={setDate} />
          <label>Interval (minutes)
            <select value={step} onChange={e => update({ intervalMinutes: Number(e.target.value) })}>
              {[15, 30, 60].map(n => <option key={n}>{n}</option>)}
            </select>
          </label>
          <label>Duration (minutes)
            <input
              type="number"
              min="1"
              max="1440"
              value={length}
              onChange={e => edit(e.target.value)}
              onBlur={() => {
                if (valid && draft !== undefined) {
                  update({ durationMinutes: Number(length) });
                  edit(undefined);
                }
              }} />
          </label>
        </div>
        <div className="actions">
          <button disabled={!date || date <= "2000-01-01"} onClick={() => move(-1)}>Previous day</button>
          <button disabled={!date || date >= "2099-12-31"} onClick={() => move(1)}>Next day</button>
          <ClearButton className="ml-auto" description="Clear the date, meeting selection and duration draft. Keep participants, schedules and saved settings."
            onMouseDown={event => event.preventDefault()}
            onClick={() => { setDate(""); select(undefined); edit(undefined); report(""); }}>Clear</ClearButton>
        </div>
      </fieldset>
    </Panel>
    <Panel>
      {message && <p role="status">{message}</p>}
        {!valid ? <p role="alert">Enter 1–1,440 minutes.</p> : table.error ? <p role="alert">{table.error}</p> : !table.value?.length ? <p>Choose a reference location and date. Expand each location to set working days and hours.</p> : <>
        <h2>{table.value.filter(row => row.fits).length} suitable slots</h2>
        <small>Suitable covers the full {duration}-minute meeting. Select any start for details.</small>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground" aria-label="Timetable legend">
          <span className="inline-flex items-center gap-2"><span aria-hidden className="size-3 rounded-sm bg-success/20" />Working hours</span>
          <span className="inline-flex items-center gap-2"><span aria-hidden className="size-3 rounded-sm bg-amber-500/20" />Outside working hours</span>
          <span className="inline-flex items-center gap-2"><span aria-hidden className="size-3 rounded-sm bg-error/20" />Typical sleep hours</span>
          <span className="inline-flex items-center gap-2"><span aria-hidden className="size-3 rounded-sm border-2 border-accent" />Suitable full meeting start</span>
        </div>
        {selected && <><output className="summary">{summary}</output><div className="actions">
          <Copy label="Copy summary" value={summary} />
          <button
            onClick={() => {
              try {
                download("meeting.ics", calendar(selected.ms, duration, summary), "text/calendar");
                report("Calendar download requested.");
              } catch { report("Calendar download failed."); }
            }}>Export .ics</button>
        </div></>}
        <div className="max-h-[65vh] max-w-full overflow-auto" tabIndex={0} role="region" aria-label="Meeting timetable">
          <table className="w-max min-w-full text-left text-sm tabular-nums">
            <thead className="sticky top-0 z-10 bg-surface">
              <tr><th scope="col" className="sticky left-0 z-20 min-w-28 bg-surface p-2">Time slot</th>
                {locations.map((location, index) => <th scope="col" key={location.location} className="min-w-36 border-l bg-surface p-2 text-center">
                  {index === 0 && <span className="block text-xs text-muted-foreground">Reference</span>}{title(location.location)}
                </th>)}
              </tr>
            </thead>
            <tbody>
              {table.value.map((row, rowIndex) => {
                const referenceZone = locationZone(locations[0].location);
                const referenceDate = local(row.ms, referenceZone).date;
                const previousReferenceDate = rowIndex ? local(table.value[rowIndex - 1].ms, referenceZone).date : "";
                const referenceOccurrence = repeated.get(referenceZone)?.get(row.ms);
                return <tr key={row.ms} className="border-t">
                  <th scope="row" className="sticky left-0 z-10 min-w-28 bg-surface p-2 text-left">
                    {(!rowIndex || referenceDate !== previousReferenceDate) && <span className="block text-xs font-normal text-muted-foreground">{referenceDate}</span>}
                    <span className="whitespace-nowrap">{time12(row.ms, referenceZone)}</span>
                    {referenceOccurrence && <span className="block text-xs font-normal">{referenceOccurrence}</span>}
                    {row.fits && <span className="sr-only"> · Suitable full meeting start</span>}
                  </th>
                  {row.cells.map((cell, locationIndex) => {
                  const location = locations[locationIndex];
                  const parts = cell.kind.split(" / ");
                  const category = parts.length > 1 ? "Mixed hours" : parts[0] === "Work" ? "Working hours" : parts[0] === "Sleep" ? "Sleep hours" : "Outside working hours";
                  const tone = parts.includes("Sleep") ? "bg-error/15" : parts.length > 1 || parts[0] === "Off" ? "bg-amber-500/15" : "bg-success/15";
                  const cellDate = local(row.ms, locationZone(location.location)).date;
                  const previousCellDate = rowIndex ? local(table.value[rowIndex - 1].ms, locationZone(location.location)).date : "";
                  const dayChanged = !rowIndex || cellDate !== previousCellDate;
                  const selection = slot === row.ms;
                  const localOccurrence = repeated.get(locationZone(location.location))?.get(row.ms);
                  const label = `${title(location.location)}, ${cellDate} ${time12(row.ms, locationZone(location.location))}${localOccurrence ? `, ${localOccurrence}` : ""}, ${category}${row.fits ? ", suitable full meeting start" : ""}`;
                  return <td key={location.location} className={`border-l p-1 ${tone} ${row.fits ? "ring-1 ring-inset ring-accent" : ""} ${selection ? "ring-2 ring-inset ring-foreground" : ""}`}>
                    <button type="button" aria-label={label} aria-pressed={selection} onClick={() => select(row.ms)} className="flex min-h-14 w-full min-w-32 flex-col justify-center rounded px-2 py-1 text-left hover:bg-hover">
                      {dayChanged && <span className="whitespace-nowrap text-xs text-muted-foreground">{cellDate}</span>}
                      <span className="whitespace-nowrap font-semibold">{time12(row.ms, locationZone(location.location))}</span>
                      {localOccurrence && <span className="text-xs">{localOccurrence}</span>}
                    </button>
                  </td>;
                })}
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      </>}
    </Panel>
  </>;
}
