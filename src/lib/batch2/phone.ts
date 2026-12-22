import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, validatePhoneNumberLength, type CountryCode } from "libphonenumber-js/max";

export const countries = getCountries();
export type { CountryCode };
export { getCountryCallingCode };
export function countryName(code: CountryCode) {
  return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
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
    type: parsed.getType()?.replaceAll("_", " ").toLowerCase() ?? "Unknown",
    standard: national,
    hyphenated: national.replace(/\D+/g, "-").replace(/^-|-$/g, ""),
    international: parsed.formatInternational(),
    e164: parsed.number
  };
}
