"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { TextWorkspace } from "@/components/text-workspace";
import { controlledButton } from "@/lib/utils";
import { calendarMonthDays, getHolidayCoverage, getMonthHolidays, holidayCountries, holidaySources } from "@/lib/holiday-calendar";

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function localMonthLabel(year: number, month: number) {
  return new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(new Date(year, month, 1));
}

function localDateLabel(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(new Date(year, month - 1, day));
}

export default function HolidayCalendar() {
  const today = new Date();
  const [country, setCountry] = useState<string>(holidayCountries[0].code);
  const [month, setMonth] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [selectedDate, setSelectedDate] = useState("");
  const [previewDate, setPreviewDate] = useState("");
  const shownDate = previewDate || selectedDate;
  const monthLabel = localMonthLabel(month.year, month.month);
  const countryName = holidayCountries.find((entry) => entry.code === country)?.name ?? holidayCountries[0].name;
  const days = calendarMonthDays(month.year, month.month);
  const coverage = getHolidayCoverage(country, month.year);
  const monthHolidays = getMonthHolidays(country, month.year, month.month);
  const sources = coverage?.sourceIds.map((id) => holidaySources.find((source) => source.id === id)).filter((source) => source !== undefined) ?? [];
  const todayDate = `${today.getFullYear().toString().padStart(4, "0")}-${(today.getMonth() + 1).toString().padStart(2, "0")}-${today.getDate().toString().padStart(2, "0")}`;

  function shiftMonth(amount: number) {
    const next = new Date(month.year, month.month + amount, 1);
    setMonth({ year: next.getFullYear(), month: next.getMonth() });
    setSelectedDate("");
    setPreviewDate("");
  }

  return (
    <TextWorkspace id="holiday-calendar">
      <div className="panel mb-5 flex flex-wrap items-end gap-3 p-4 sm:p-5">
        <label className="grid min-w-0 flex-auto gap-2 font-medium" htmlFor="holiday-country">
          Country
          <select id="holiday-country" className="tool-field" value={country} onChange={(event) => { setCountry(event.target.value); setSelectedDate(""); setPreviewDate(""); }}>
            {holidayCountries.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <button {...controlledButton} className="data-action" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
            <ChevronLeft size={18} aria-hidden /> Previous
          </button>
          <button {...controlledButton} className="data-action" onClick={() => {
            const now = new Date();
            setMonth({ year: now.getFullYear(), month: now.getMonth() });
            setSelectedDate("");
            setPreviewDate("");
          }}>
            <CalendarDays size={18} aria-hidden /> Today
          </button>
          <button {...controlledButton} className="data-action" aria-label="Next month" onClick={() => shiftMonth(1)}>
            Next <ChevronRight size={18} aria-hidden />
          </button>
        </div>
      </div>

      <section className="panel p-4 sm:p-5" aria-labelledby="holiday-month">
        <h2 id="holiday-month" aria-live="polite" className="mb-4 text-xl font-semibold">{monthLabel}</h2>
        <table className="w-full table-fixed border-collapse border border-border text-center [&_td]:border [&_td]:border-border [&_th]:border [&_th]:border-border">
          <caption className="sr-only">Calendar for {monthLabel}</caption>
          <thead>
            <tr>{weekdays.map((day) => <th key={day} scope="col" className="pb-2 text-xs font-medium text-muted-foreground sm:text-sm">
              <span className="sr-only sm:not-sr-only">{day}</span><span className="sm:hidden" aria-hidden>{day.slice(0, 1)}</span>
            </th>)}</tr>
          </thead>
          <tbody>
            {Array.from({ length: days.length / 7 }, (_, row) => <tr key={row}>
              {days.slice(row * 7, row * 7 + 7).map((cell, column) => {
                const matching = cell ? monthHolidays.filter((holiday) => holiday.date === cell.date) : [];
                return <td key={column} className="p-0.5 align-top">
                  {cell ? matching.length ? <button type="button" className={`holiday-date has-holiday ${cell.date === todayDate ? "is-today" : ""} ${cell.date === selectedDate ? "is-selected" : ""}`}
                    aria-current={cell.date === todayDate ? "date" : undefined}
                    aria-label={`${localDateLabel(cell.date)}: ${matching.map(holiday => `${holiday.name}${holiday.observed ? ", observed or replacement date" : ""}`).join("; ")}`}
                    title={matching.map(holiday => `${holiday.name}${holiday.observed ? " (observed or replacement date)" : ""}`).join("\n")}
                    aria-pressed={selectedDate === cell.date}
                    onMouseEnter={() => setPreviewDate(cell.date)} onMouseLeave={() => setPreviewDate("")}
                    onFocus={() => setPreviewDate(cell.date)} onBlur={() => setPreviewDate("")}
                    onClick={() => setSelectedDate(current => current === cell.date ? "" : cell.date)}>
                    <time dateTime={cell.date} className={`grid size-8 place-items-center rounded-full tabular-nums ${cell.date === todayDate ? "bg-selected text-accent" : ""}`}>{cell.day}</time>
                  </button> : <div className={`holiday-date ${cell.date === todayDate ? "is-today" : ""}`}><time dateTime={cell.date} aria-current={cell.date === todayDate ? "date" : undefined} className="grid size-8 place-items-center rounded-full tabular-nums">{cell.day}</time></div> : <span aria-hidden className="block min-h-12" />}
                </td>;
              })}
            </tr>)}
          </tbody>
        </table>
      </section>

      {shownDate && <section className="panel mt-3 p-4" aria-live="polite" aria-label="Holidays on selected date">
        <h2 className="font-semibold">{localDateLabel(shownDate)}</h2>
        <ul className="mt-2 list-inside list-disc">
          {monthHolidays.filter(holiday => holiday.date === shownDate).map(holiday => <li key={holiday.id}>
            {holiday.name}{holiday.observed && <span className="ml-2 text-sm text-warning">Observed or replacement date</span>}
          </li>)}
        </ul>
      </section>}

      <section className="panel mt-5 p-4 sm:p-5" aria-labelledby="holiday-list-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="holiday-list-heading" className="text-lg font-semibold">Holidays this month</h2>
            <p className="mt-1 text-sm text-muted-foreground">{countryName} · {coverage?.jurisdiction ?? "No supported coverage"}</p>
          </div>
          {coverage && <span className={`rounded-full px-3 py-1 text-xs font-semibold ${coverage.status === "verified" ? "bg-success/15 text-success" : coverage.status === "partial" ? "bg-warning/15 text-warning" : "bg-muted text-muted-foreground"}`}>
            {coverage.status === "verified" ? "Verified coverage" : coverage.status === "partial" ? "Partial coverage" : "Unavailable"}
          </span>}
        </div>
        {coverage?.note && <p className="mt-3 text-sm text-muted-foreground">{coverage.note}</p>}
        {coverage?.status === "unavailable" || !coverage ? <p role="status" className="mt-3 rounded-lg border border-border p-3 text-sm text-muted-foreground">
          Holiday data is unavailable for {countryName} in {monthLabel}. This does not mean there are no holidays.
        </p> : monthHolidays.length > 0 ? <ul className="mt-4 divide-y divide-border" aria-label={`Holidays in ${monthLabel}`}>
          {monthHolidays.map((holiday) => <li key={holiday.id} className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0">
            <div className="min-w-0">
              <p className="font-medium">{holiday.name}{holiday.observed && <span className="ml-2 rounded bg-warning/15 px-2 py-0.5 text-xs text-warning">Observed</span>}</p>
              {holiday.observedFor && <p className="text-xs text-muted-foreground">In lieu of {localDateLabel(holiday.observedFor)}</p>}
              <p className="mt-1 text-sm text-muted-foreground">{holiday.classification} · {holiday.jurisdiction}</p>
            </div>
            <time dateTime={holiday.date} className="shrink-0 text-sm tabular-nums text-muted-foreground">{localDateLabel(holiday.date)}</time>
          </li>)}
        </ul> : <p role="status" className="mt-4 rounded-lg border border-border p-3 text-sm text-muted-foreground">
          No listed holidays for this month within the coverage shown. This does not exclude holidays outside that coverage.
        </p>}
        {sources.length > 0 && <div className="mt-4 border-t border-border pt-3">
          <h3 className="text-sm font-semibold">Official sources</h3>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {sources.map((source) => <li key={source.id}><a className="link" href={source.url} target="_blank" rel="noreferrer">{source.organization}<span className="sr-only"> (opens in a new tab)</span></a></li>)}
          </ul>
        </div>}
      </section>
    </TextWorkspace>
  );
}
