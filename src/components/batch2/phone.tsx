"use client";

import { useState } from "react";
import { TextWorkspace } from "../text-workspace";
import { Panel } from "../workbench";
import { IconCopy } from "../batch1/polish-controls";
import { useToolReset } from "../batch4/use-tool-reset";
import { geographicAreasForCountry, completeNumber, countries, countryName, getCountryCallingCode, phoneResult, type CountryCode } from "@/lib/batch2/phone";

export default function Phone() {
  const [input, setInput] = useState(""), [context, setContext] = useState<CountryCode | "">("");
  const [search, setSearch] = useState(""), [country, setCountry] = useState<CountryCode | "">("");
  const [area, setArea] = useState("");
  const [areaSearch, setAreaSearch] = useState(""), [subscriber, setSubscriber] = useState("");
  useToolReset("phone-number-formatter", () => { setInput(""); setContext(""); setSearch(""); setCountry(""); setArea(""); setAreaSearch(""); setSubscriber(""); });
  const result = phoneResult(input, context || undefined);
  const ordered = countries.map(code => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name));
  const areas = country ? geographicAreasForCountry(country) : [];
  const selectedArea = areas.find(a => a.key === area);
  const filtered = areas.filter(a => (a.label + " " + a.code).toLowerCase().includes(areaSearch.trim().toLowerCase()));
  const code = country ? "+" + getCountryCallingCode(country) : "";
  const completed = country ? completeNumber(country, selectedArea?.code ?? "", subscriber) : undefined;
  return <TextWorkspace id="phone-number-formatter">
    <Panel><h2>Phone number</h2>
      <div className="grid gap-3 sm:grid-cols-2">
      <label>Phone Number<input value={input} maxLength={80} placeholder="+1 213 373 4253" onChange={e => setInput(e.target.value)}/></label>
      <label>Country<select value={context} onChange={e => setContext(e.target.value as CountryCode | "")}>
        <option value="">Choose for national input</option>{ordered.map(c => <option key={c.code} value={c.code}>{c.name} ({c.code})</option>)}
      </select></label>
      </div>
      <p role="status" className={/^(Invalid number|Incomplete|Possible length)/.test(result.status) ? "text-error" : ""}>{result.status}</p>
      <div className="grid gap-2 sm:grid-cols-3">
        <div>Country<strong className="block">{result.country ?? "—"}</strong></div>
        <div>Area<strong className="block">{result.area ?? "Unavailable"}</strong></div>
        <div>Type<strong className="block capitalize">{result.type ?? "Unknown"}</strong></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">{([["Standard", result.standard], ["Hyphenated", result.hyphenated], ["International", result.international], ["E.164", result.e164]] as const).map(([label, value]) =>
        <div key={label} className="flex min-w-0 items-center justify-between gap-2 border-t border-control py-2">
          <div className="min-w-0"><span className="text-sm text-muted-foreground">{label}</span><output className="block break-words font-semibold tabular-nums">{value ?? "—"}</output></div>
          <IconCopy value={value ?? ""} label={"Copy " + label}/>
        </div>)}</div>
    </Panel>
    <Panel><h2>Country/Area Code Finder</h2>
      <div className="grid gap-3 sm:grid-cols-2"><label>Country<input list="phone-countries" value={search} placeholder="Search countries" onChange={e => {
        const value = e.target.value; setSearch(value);
        setCountry(ordered.find(c => c.name + " (" + c.code + ")" === value)?.code ?? "");
        setArea(""); setAreaSearch(""); setSubscriber("");
      }}/></label>
      <label>Area<select aria-label="Area" value={area} disabled={!areas.length} onChange={e => { setArea(e.target.value); setSubscriber(""); }}>
        <option value="">{areas.length ? "Select area" : "Unavailable"}</option>
        {selectedArea && !filtered.slice(0, 100).some(a => a.key === area) && <option value={area}>{selectedArea.label} ({selectedArea.code})</option>}
        {filtered.slice(0, 100).map(a => <option key={a.key} value={a.key}>{a.label} ({a.code})</option>)}
      </select></label></div>
      {areas.length > 0 && <label>Search areas<input type="search" placeholder="City, region or area code" value={areaSearch}
        onChange={e => setAreaSearch(e.target.value)}/></label>}
      {areas.length > 0 && <small>{filtered.length > 100 ? "Showing the first 100 matches. Search to narrow the list." : filtered.length + " matching area labels."} Geographic labels may cover only part of an area code.</small>}
      <datalist id="phone-countries">{ordered.map(c => <option key={c.code} value={c.name + " (" + c.code + ")"}/>)}</datalist>
      <small>Geographic descriptions cover supported NANP prefixes. Other calling codes remain available worldwide.</small>
      <div className="flex flex-wrap items-center gap-2"><output>{code || "Choose a country"}</output><IconCopy value={code} label="Copy calling code"/></div>
      {country && <>
        <div className="grid items-end gap-2 sm:grid-cols-[auto_1fr]">
          {selectedArea && <strong className="pb-3 tabular-nums">{code} {selectedArea.code}</strong>}
          <label>{selectedArea ? "Subscriber number" : "National number"}<input inputMode="tel" value={subscriber}
            placeholder={selectedArea ? "555-0123" : "Enter national number"} maxLength={80} onChange={e => setSubscriber(e.target.value)}/></label>
        </div>
        <p role="status" className="text-sm text-muted-foreground">{completed?.status}</p>
        <div className="flex flex-wrap items-center gap-2"><output className="font-semibold tabular-nums">{completed?.international ?? "—"}</output>
          <IconCopy value={completed?.e164 ?? ""} label="Copy completed E.164 number"/></div>
      </>}
    </Panel>
    <p className="text-sm text-muted-foreground">Numbering metadata describes assigned prefixes. It does not establish a person’s location, ownership, carrier or reachability.</p>
  </TextWorkspace>;
}
