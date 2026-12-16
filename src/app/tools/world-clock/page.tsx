"use client";

import { Moon, Plus, Sun, X } from "lucide-react";
import { controlledButton } from "@/lib/utils";
import { useEffect, useMemo, useState } from "react";
import { usePreferences } from "@/components/preferences";
import { useRemovalFocus } from "@/components/use-removal-focus";
import { TextWorkspace } from "@/components/text-workspace";
import { cities, cityLimit, clockFormatter, clockReading } from "@/lib/clock";
import { defaultClockSchedule } from "@/lib/records";
import { local, period, relativeOffset } from "@/lib/zones";

function ClockFace({ zone, instant, format }: {
  zone: string;
  instant: Date | null;
  format: "12h" | "24h";
}) {
  const formatter = useMemo(() => clockFormatter(zone), [zone]);
  if (!instant) return <p>Loading time…</p>;
  if (!formatter) return <p className="text-error">This browser doesn’t support {zone}.</p>;
  const { time, date, offset, day } = clockReading(formatter, instant, format);
  const cityLocal = local(instant.getTime(), zone);
  const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const deviceOffset = local(instant.getTime(), deviceZone).offset;
  const availability = period({ location: "", ...defaultClockSchedule }, cityLocal);
  const Icon = day ? Sun : Moon;
  return (
    <>
      <p className="my-2 text-3xl font-semibold tracking-tight tabular-nums">{time}</p>
      <p className="text-sm text-muted-foreground">{date}</p>
      <div className="mt-4 flex flex-wrap items-center justify-between border-t pt-3 text-sm">
        <span>{offset}</span>
        <span className="flex items-center gap-2 text-accent">
          <Icon size={17} aria-hidden /> {day ? "Day" : "Night"}
        </span>
      </div>
      <p className="clock-status mt-2 text-sm" aria-live="off">{availability === "Work" ? "Within working hours" : availability === "Sleep" ? "Outside working hours · typical sleep period" : "Outside working hours"}</p>
      <p className="clock-relative text-sm text-muted-foreground">{relativeOffset(cityLocal.offset - deviceOffset)}</p>
    </>
  );
}

function ClockGrid({ removalRef }: { removalRef: ReturnType<typeof useRemovalFocus> }) {
  const { state, save, snapshot } = usePreferences();
  const { worldClock } = state;
  const { cityIds, format } = worldClock;
  const [instant, setInstant] = useState<Date | null>(null);

  useEffect(() => {
    const refresh = () => setInstant(new Date());
    const initial = window.setTimeout(refresh, 0);
    const timer = window.setInterval(refresh, 1000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);

  return (
    <div className="card-grid clock-grid">
      {cityIds.map((id) => {
        const city = cities.find((entry) => entry.id === id)!;
        return (
          <article key={id} className="panel p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">{city.name}</h2>
              <button {...controlledButton} ref={removalRef(id)} className="icon-button -my-2" disabled={!snapshot} aria-label={`Remove ${city.name}`}
                onClick={() => void save({ action: "city", id, selected: false })}>
                <X size={19} aria-hidden />
              </button>
            </div>
            <ClockFace zone={city.zone} instant={instant} format={format} />
          </article>
        );
      })}
    </div>
  );
}

export default function WorldClock() {
  const { state: { worldClock }, save, snapshot } = usePreferences();
  const { cityIds, format } = worldClock;
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState("");
  const matches = cities.filter(({ id, name }) =>
    !cityIds.includes(id) && name.toLowerCase().includes(query.trim().toLowerCase()));
  const selected = matches.find(({ id }) => id === selection) ?? matches[0];
  const full = cityIds.length >= cityLimit;
  const removalRef = useRemovalFocus(cityIds, selected ? "city-select" : "city-filter");

  return (
    <TextWorkspace id="world-clock">
      <div className="panel mb-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid min-w-0 flex-auto gap-2 font-medium">
            Filter cities
            <input autoComplete="off" id="city-filter" type="search" className="tool-field min-w-0" placeholder="Search by name" disabled={adding}
              value={query} onChange={(event) => { setQuery(event.target.value); setSelection(""); }} />
          </label>
          <label className="grid min-w-0 flex-auto gap-2 font-medium">
            City
            <select autoComplete="off" id="city-select" className="tool-field" value={selected?.id ?? ""} disabled={adding || !selected}
              onChange={(event) => setSelection(event.target.value)}>
              {!selected && <option value="">No matches</option>}
              {matches.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <button {...controlledButton} className="text-action bg-accent text-surface enabled:hover:underline"
            disabled={!snapshot || adding || full || !selected} onClick={async () => {
              setAdding(true);
              if (await save({ action: "city", id: selected.id, selected: true })) {
                setQuery("");
                setSelection("");
              }
              setAdding(false);
            }}>
            <Plus size={18} aria-hidden /> Add City
          </button>
          <label className="grid gap-2 font-medium">
            Time format
            <select autoComplete="off" className="tool-field" disabled={!snapshot} value={format} onChange={(event) =>
              void save({ action: "format", format: event.target.value === "24h" ? "24h" : "12h" })}>
              <option value="12h">12-hour</option>
              <option value="24h">24-hour</option>
            </select>
          </label>
        </div>
        <p role="status" className="mt-3 text-sm text-muted-foreground">
          {full ? "20-city limit reached. Remove a city to add another." :
            !selected ? "No unselected cities match your search." : `${cityIds.length} of ${cityLimit} cities selected`}
        </p>
      </div>
      {cityIds.length ? <ClockGrid removalRef={removalRef} /> :
        <p className="panel p-6 text-center">No cities selected. Choose a city above and select Add City.</p>}
      <p className="mt-5 text-sm text-muted-foreground">
        Times depend on your device clock and browser time zone data. Day and night are approximate.
        Day runs from 06:00 through 17:59 local time.
      </p>
    </TextWorkspace>
  );
}
