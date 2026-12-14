"use client";
import { useMemo, useState } from "react";
import { cities } from "@/lib/clock";
import { locationZone, type Settings } from "@/lib/records";
import { zoneDate, instants, isoDay, local, minute, reading, signed, timetable, calendar, wall } from "@/lib/zones";
import { usePreferences } from "./preferences";
import { Panel, Copy, Days, attempt, download } from "./workbench";

function title(id: string) {
  return cities.find(c => "city:" + c.id === id)?.name ?? locationZone(id);
}
function Place({ used, add, label }: { used: string[]; add: (id: string) => void; label: string }) {
  const [q, search] = useState("");
  const { snapshot } = usePreferences();
  // Zone lists vary by browser and server ICU version. Populate them after hydration.
  const ready = snapshot !== null;
  const options = useMemo(() => [...cities.map(c => "city:" + c.id), ...["UTC", ...(ready && Intl.supportedValuesOf ? Intl.supportedValuesOf("timeZone") : [])].map(z => "zone:" + z)], [ready]);
  const matches = options.filter(id => !used.includes(id) && (title(id) + " " + locationZone(id)).replaceAll("_", " ").toLowerCase().includes(q.trim().replaceAll("_", " ").toLowerCase()));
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
        {matches.map(id => <option key={id} value={id}>{title(id)}{id.startsWith("city:") ? " · " + locationZone(id) : ""}</option>)}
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
  const [date, setDate] = useState(""), [time, setTime] = useState("12:00"), [choice, choose] = useState("");
  function update(patch: Partial<Settings["converter"]>) {
    void save({ action: "settings", change: s => ({ ...s, converter: { ...s.converter, ...patch } }) });
  }
  const resolved = useMemo(() => attempt(() => source && date && time ? instants(date, time, locationZone(source)) : []), [source, date, time]);
  const choices = resolved.value ?? [];
  const ms = choices.length === 1 ? choices[0] : choices.find(n => String(n) === choice);
  const lines = ms === undefined || !source ? [] : [source, ...destinations].map(id => {
    const zone = locationZone(id), v = local(ms, zone);
    const delta = (wall(v.date) - wall(date)) / 86400000;
    const day = delta === 0 ? "Same day" : delta === 1 ? "Next day" : delta === -1 ? "Previous day" : delta + " days";
    return title(id) + " · " + reading(ms, zone, format === "12h") + (id === source ? " (source)" : " · " + day + " · difference " + signed(v.offset - local(ms, locationZone(source)).offset));
  });
  return <Panel>
    <fieldset className="grid gap-4" disabled={!snapshot}>
      <Place
        used={source ? [source, ...destinations] : destinations}
        label={source ? "Add destination" : "Choose source"}
        add={id => {
          choose("");
          update(source ? { destinations: [...destinations, id] } : { source: id });
        }} />
      {source && <div className="actions">
        <strong>From {title(source)}</strong>
        <button onClick={() => {
          choose("");
          update({ source: null });
        }}>Change source</button>
      </div>}
      {destinations.map(id => <div className="actions" key={id}>{title(id)}
        <button
          onClick={() => {
            choose("");
            update({ source: id, destinations: source ? destinations.map(d => d === id ? source : d) : destinations.filter(d => d !== id) });
          }}>Use as source</button>
        <button onClick={() => update({ destinations: destinations.filter(v => v !== id) })}>Remove {title(id)}</button>
      </div>)}
      <div className="fields">
        <DateInput date={date} set={v => {
          choose("");
          setDate(v);
        }} />
        <label>Source time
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
    {!destinations.length && <small>Select a source and add destinations to compare local times.</small>}
    {lines.map(line => <div key={line} className="actions summary"><span className="flex-1">{line}</span><Copy value={line} /></div>)}
    <div className="actions">
      <Copy label="Copy all" value={lines.join("\n")} />
      <button onClick={() => {
        choose("");
        setDate("");
        setTime("");
      }}>Clear date and time</button>
    </div>
  </Panel>;
}

export function Planner() {
  const { state, save, snapshot } = usePreferences();
  const { locations, intervalMinutes: step, durationMinutes: duration } = state.planner;
  const [date, setDate] = useState(""), [slot, select] = useState<number>(), [message, report] = useState("");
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
  const selected = draft === undefined && table.value?.find(row => row.ms === slot);
  const summary = selected ? locations.map(({ location: id }) => title(id) + ": " + reading(selected.ms, locationZone(id)) + " – " + reading(selected.ms + duration * minute, locationZone(id))).join("\n") + "\nDuration: " + duration + " minutes" : "";
  return <>
    <Panel>
      <fieldset disabled={!snapshot} className="grid gap-4">
        <Place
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
        </div>
      </fieldset>
    </Panel>
    <Panel>
      {message && <p role="status">{message}</p>}
      {!valid ? <p role="alert">Enter 1–1,440 minutes.</p> : table.error ? <p role="alert">{table.error}</p> : !table.value?.length ? <p>Choose a reference city and date. Expand each location to set working days and hours.</p> : <>
        <h2>{table.value.filter(row => row.fits).length} suitable starts</h2>
        <small>Suitable covers the full {duration}-minute meeting. Each cell describes the displayed interval. Select any start for details.</small>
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
        <div className="max-h-[65vh] overflow-auto" tabIndex={0} role="region" aria-label="Meeting timetable">
          <table className="w-full text-left text-sm tabular-nums">
            <thead className="sticky top-0 z-10 bg-surface">
              <tr><th className="sticky left-0 min-w-32 bg-surface">Start</th>
                {locations.map(s => <th className="min-w-40 p-2" key={s.location}>{title(s.location)}</th>)}
              </tr>
            </thead>
            <tbody>
              {table.value.map(row => <tr key={row.ms} className="border-t">
                <td className="sticky left-0 bg-surface p-1">
                  <button aria-pressed={slot === row.ms} className={row.fits ? "text-success" : ""} onClick={() => select(row.ms)}>
                    <span className="block whitespace-nowrap">{row.fits ? "Suitable" : "Outside work"}</span>
                    {row.cells[0].text.slice(11)}
                  </button>
                </td>
                {row.cells.map((cell, i) => <td
                  key={i}
                  className={"p-2 " + (cell.kind === "Work" ? "bg-selected text-accent" : cell.kind === "Sleep" ? "bg-background text-muted-foreground" : "bg-surface")}>
                  <strong>{cell.kind}</strong><br />{cell.text}
                </td>)}
              </tr>)}
            </tbody>
          </table>
        </div>
      </>}
    </Panel>
  </>;
}
