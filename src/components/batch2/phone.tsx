"use client";

import { useState } from "react";
import { TextWorkspace } from "../text-workspace";
import { Panel } from "../workbench";
import { IconCopy } from "../batch1/polish-controls";
import { useToolReset } from "../batch4/use-tool-reset";
import { countries, countryName, getCountryCallingCode, phoneResult, type CountryCode } from "@/lib/batch2/phone";

export default function Phone() {
  const [input, setInput] = useState(""), [context, setContext] = useState<CountryCode | "">("");
  const [search, setSearch] = useState(""), [country, setCountry] = useState<CountryCode | "">("");
  useToolReset("phone-number-formatter", () => { setInput(""); setContext(""); setSearch(""); setCountry(""); });
  const result = phoneResult(input, context || undefined);
  const ordered = countries.map(code => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name));
  const filtered = ordered.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || c.code.toLowerCase().includes(search.toLowerCase()));
  const code = country ? "+" + getCountryCallingCode(country) : "";
  return <TextWorkspace id="phone-number-formatter">
    <Panel><h2>Phone number</h2>
      <label>Phone Number<input value={input} maxLength={80} placeholder="+1 213 373 4253" onChange={e => setInput(e.target.value)}/></label>
      <label>Country context<select value={context} onChange={e => setContext(e.target.value as CountryCode | "")}>
        <option value="">Choose for national input</option>{ordered.map(c => <option key={c.code} value={c.code}>{c.name} ({c.code})</option>)}
      </select></label>
      <p role="status">{result.status}</p>
      <div className="grid gap-2 sm:grid-cols-3">
        <div>Country<strong className="block">{result.country ?? "—"}</strong></div>
        <div>Area<strong className="block">Unavailable</strong></div>
        <div>Type<strong className="block capitalize">{result.type ?? "Unknown"}</strong></div>
      </div>
      {([["Standard", result.standard], ["Hyphenated", result.hyphenated], ["International", result.international], ["E.164", result.e164]] as const).map(([label, value]) =>
        <div key={label} className="flex min-w-0 items-center justify-between gap-2 border-t border-control py-2">
          <div className="min-w-0"><span className="text-sm">{label}</span><output className="block break-words">{value ?? "—"}</output></div>
          <IconCopy value={value ?? ""} label={"Copy " + label}/>
        </div>)}
    </Panel>
    <Panel><h2>Country/Area Code Finder</h2>
      <label>Search countries<input value={search} onChange={e => setSearch(e.target.value)}/></label>
      <label>Country<select value={country} onChange={e => setCountry(e.target.value as CountryCode | "")}>
        <option value="">Choose a country</option>
        {country && !filtered.some(c => c.code === country) && <option value={country}>{countryName(country)}</option>}
        {filtered.map(c => <option key={c.code} value={c.code}>{c.name} ({c.code})</option>)}
      </select></label>
      <label>Area<select disabled><option>Unavailable</option></select></label>
      <small>Geographic area-code coverage is unavailable. Calling codes come from the numbering metadata.</small>
      <div className="flex items-center gap-2"><output>{code || "Choose a country"}</output><IconCopy value={code} label="Copy calling code"/></div>
    </Panel>
    <p className="text-sm text-muted-foreground">Numbering patterns do not establish ownership, location, carrier or reachability.</p>
  </TextWorkspace>;
}
