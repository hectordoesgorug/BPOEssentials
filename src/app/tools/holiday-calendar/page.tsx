"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { TextWorkspace } from "@/components/text-workspace";
import { controlledButton } from "@/lib/utils";
import { calendarMonthDays, holidayCountries } from "@/lib/holiday-calendar";

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function localMonthLabel(year: number, month: number) {
  return new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(new Date(year, month, 1));
}

export default function HolidayCalendar() {
  const today = new Date();
  const [country, setCountry] = useState<string>(holidayCountries[0].code);
  const [month, setMonth] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const monthLabel = localMonthLabel(month.year, month.month);
  const countryName = holidayCountries.find((entry) => entry.code === country)?.name ?? holidayCountries[0].name;
  const days = calendarMonthDays(month.year, month.month);
  const todayDate = `${today.getFullYear().toString().padStart(4, "0")}-${(today.getMonth() + 1).toString().padStart(2, "0")}-${today.getDate().toString().padStart(2, "0")}`;

  function shiftMonth(amount: number) {
    const next = new Date(month.year, month.month + amount, 1);
    setMonth({ year: next.getFullYear(), month: next.getMonth() });
  }

  return (
    <TextWorkspace id="holiday-calendar">
      <div className="panel mb-5 flex flex-wrap items-end gap-3 p-4 sm:p-5">
        <label className="grid min-w-0 flex-auto gap-2 font-medium" htmlFor="holiday-country">
          Country
          <select id="holiday-country" className="tool-field" value={country} onChange={(event) => setCountry(event.target.value)}>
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
        <table className="w-full table-fixed text-center">
          <caption className="sr-only">Calendar for {monthLabel}</caption>
          <thead>
            <tr>{weekdays.map((day) => <th key={day} scope="col" className="pb-2 text-xs font-medium text-muted-foreground sm:text-sm">
              <span className="sr-only sm:not-sr-only">{day}</span><span className="sm:hidden" aria-hidden>{day.slice(0, 1)}</span>
            </th>)}</tr>
          </thead>
          <tbody>
            {Array.from({ length: days.length / 7 }, (_, row) => <tr key={row}>
              {days.slice(row * 7, row * 7 + 7).map((cell, column) => <td key={column} className="p-0.5 align-top">
                {cell ? <time dateTime={cell.date} aria-current={cell.date === todayDate ? "date" : undefined}
                  className={`mx-auto grid min-h-10 w-full max-w-12 place-items-center rounded-lg tabular-nums ${cell.date === todayDate ? "bg-selected font-semibold text-accent" : ""}`}>
                  {cell.day}
                </time> : <span aria-hidden className="block min-h-10" />}
              </td>)}
            </tr>)}
          </tbody>
        </table>
      </section>

      <section className="panel mt-5 p-4 sm:p-5" aria-labelledby="holiday-list-heading">
        <h2 id="holiday-list-heading" className="text-lg font-semibold">Holidays this month</h2>
        <p role="status" className="mt-3 text-sm text-muted-foreground">
          Holiday data is unavailable for {countryName} in {monthLabel}. This does not mean there are no holidays. No dates are marked until verified data is available.
        </p>
      </section>
    </TextWorkspace>
  );
}
