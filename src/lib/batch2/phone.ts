import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, validatePhoneNumberLength, type CountryCode } from "libphonenumber-js/max";
import prefixes from "./nanp-prefixes";

export const countries = getCountries();
export type { CountryCode };
export { getCountryCallingCode };
export function countryName(code: CountryCode) {
  return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
}
let prefixMap: Map<string, string> | undefined;
function geographicPrefixes() {
  if (!prefixMap) prefixMap = new Map(prefixes.map(row => {
    const split = row.indexOf("|");
    return [row.slice(0, split), row.slice(split + 1)];
  }));
  return prefixMap;
}
function geographicNumber(number: string) {
  const parsed = parsePhoneNumberFromString(number);
  return parsed?.isValid() && parsed.countryCallingCode === "1" && parsed.country &&
    ["FIXED_LINE", "MOBILE", "FIXED_LINE_OR_MOBILE"].includes(parsed.getType() ?? "") ? parsed : undefined;
}
export function nanpArea(number: string) {
  const parsed = geographicNumber(number);
  if (!parsed) return undefined;
  const digits = parsed.number.slice(1), data = geographicPrefixes();
  for (let length = digits.length; length >= 4; length--) {
    const label = data.get(digits.slice(0, length));
    if (label) return label;
  }
  return undefined;
}
let areaCatalog: Map<CountryCode, string[]> | undefined;
export function areasForCountry(country: CountryCode): string[] {
  if (getCountryCallingCode(country) !== "1") return [];
  if (!areaCatalog) {
    areaCatalog = new Map();
    const npas = new Set(prefixes.map(row => row.slice(0, 4)));
    const assigned = new Set<string>();
    function assign(npa: string, number: string) {
      const parsed = geographicNumber(number);
      if (!parsed?.country || parsed.getPossibleCountries().length !== 1 || !nanpArea(parsed.number)) return;
      const list = areaCatalog!.get(parsed.country) ?? [];
      list.push(npa.slice(1)); areaCatalog!.set(parsed.country, list); assigned.add(npa);
    }
    for (const npa of npas) {
      assign(npa, "+" + npa + "5550123");
    }
    // Some territories do not accept the 555 suffix. Validate a number from
    // each remaining source prefix against the numbering metadata instead.
    for (const row of prefixes) {
      const prefix = row.slice(0, row.indexOf("|")), npa = prefix.slice(0, 4);
      if (!assigned.has(npa) && prefix.length <= 11) assign(npa, "+" + prefix.padEnd(11, "0"));
    }
    for (const list of areaCatalog.values()) list.sort();
  }
  return areaCatalog.get(country) ?? [];
}
export function phoneResult(input: string, country?: CountryCode) {
  const value = input.trim();
  if (!value) return { status: "Enter a phone number." };
  if (value.length > 80 || !/^[+\d\s().-]+$/.test(value)) return { status: "Invalid number." };
  if (!value.startsWith("+") && !country) return { status: "Choose a country for national input." };
  const parsed = parsePhoneNumberFromString(value, { defaultCountry: country, extract: false });
  if (!parsed) {
    const length = validatePhoneNumberLength(value, country);
    return { status: length === "TOO_SHORT" ? "Incomplete number." : "Invalid number." };
  }
  if (!parsed.isValid()) return { status: parsed.isPossible() ? "Possible length, unrecognized number." : "Incomplete or invalid number." };
  const possible = parsed.getPossibleCountries();
  const national = parsed.formatNational();
  return {
    status: "Recognized numbering pattern",
    country: possible.length === 1 ? countryName(possible[0]) : "Shared calling code or non-geographic",
    area: nanpArea(parsed.number),
    type: parsed.getType()?.replaceAll("_", " ").toLowerCase() ?? "Unknown",
    standard: national,
    hyphenated: national.replace(/\D+/g, "-").replace(/^-|-$/g, ""),
    international: parsed.formatInternational(),
    e164: parsed.number
  };
}
