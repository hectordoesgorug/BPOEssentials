export const holidayCountries = [
  { code: "PH", name: "Philippines" },
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "NZ", name: "New Zealand" },
  { code: "SG", name: "Singapore" },
  { code: "IN", name: "India" },
  { code: "JP", name: "Japan" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "AE", name: "United Arab Emirates" },
] as const;

export type HolidayCountry = (typeof holidayCountries)[number]["code"];
export type Holiday = {
  id: string;
  country: HolidayCountry;
  date: string;
  name: string;
  classification: string;
  jurisdiction: string;
  sourceId: string;
  observed: boolean;
  observedFor?: string;
};
export type HolidaySource = { id: string; organization: string; url: string; note: string; redistributionBasis: string };
export type HolidayCoverage = {
  country: HolidayCountry;
  year: number;
  status: "verified" | "partial" | "unavailable";
  verifiedOn: string;
  jurisdiction: string;
  note: string;
  sourceIds: readonly string[];
};
export type CalendarDay = { day: number; date: string } | null;

export const holidaySources: readonly HolidaySource[] = [
  { id: "ph-2026", organization: "Presidential Communications Office of the Philippines", url: "https://pco.gov.ph/wp-content/uploads/2025/09/20250903-PROC-1006-FRM.pdf.pdf", note: "Proclamation No. 1006 (2025), national holidays for 2026.", redistributionBasis: "Only independently structured dates and names from the official proclamation are included; no layout or descriptive text is reproduced." },
  { id: "ph-2027", organization: "Supreme Court of the Philippines E-Library", url: "https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/7/102791", note: "Proclamation No. 1427 (2026), national holidays for 2027; Eid dates are announced separately.", redistributionBasis: "Only independently structured dates and names from the official proclamation are included; no layout or descriptive text is reproduced." },
  { id: "ph-eid-fitr-2026", organization: "Presidential Communications Office of the Philippines", url: "https://pco.gov.ph/news_releases/palace-declares-march-20-regular-holiday-nationwide-for-eidl-fitr/", note: "Proclamation No. 1189, nationwide Eid'l Fitr holiday on March 20, 2026.", redistributionBasis: "Only the independently structured date and name from the official proclamation are included." },
  { id: "ph-eid-adha-2026", organization: "Presidential Communications Office of the Philippines", url: "https://pco.gov.ph/news_releases/palace-declares-may-27-as-a-regular-holiday-for-eidl-adha-observance/", note: "Proclamation No. 1264, nationwide Eid'l Adha holiday on May 27, 2026.", redistributionBasis: "Only the independently structured date and name from the official proclamation are included." },
  { id: "us-opm", organization: "U.S. Office of Personnel Management", url: "https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/", note: "Federal employee holiday schedules for 2026 and 2027; state and private-sector schedules can differ.", redistributionBasis: "Independent factual schedule; U.S. government copyright rules have territorial and third-party exceptions, so no OPM page text or design is copied." },
  { id: "gb-gov", organization: "GOV.UK", url: "https://www.gov.uk/bank-holidays", note: "Bank holidays for England and Wales. Scotland and Northern Ireland are not represented here.", redistributionBasis: "Government data published under GOV.UK's Open Government Licence framework; only dates and names are extracted with source attribution." },
  { id: "ca-cra", organization: "Canada Revenue Agency", url: "https://www.canada.ca/en/revenue-agency/services/tax/public-holidays.html", note: "CRA public-holiday calendar; selected common federal dates. Province and territory schedules differ.", redistributionBasis: "Government of Canada Open Government Licence applies to material made available under that licence; only factual dates and names are used with attribution." },
  { id: "au-fw", organization: "Australian Fair Work Ombudsman", url: "https://www.fairwork.gov.au/employment-conditions/public-holidays", note: "State and territory public-holiday schedules; this calendar shows only the common nationwide dates.", redistributionBasis: "Dates and names are independently structured facts from the statutory public-holiday schedules; no page prose or table arrangement is reproduced." },
  { id: "nz-en", organization: "Employment New Zealand", url: "https://www.employment.govt.nz/leave-and-holidays/public-holidays/public-holidays-and-anniversary-dates", note: "National public holidays, actual and observed dates. Regional anniversary days are excluded.", redistributionBasis: "Only independently structured dates and names are included; no source wording or layout is reproduced." },
  { id: "sg-2026", organization: "Singapore Ministry of Manpower", url: "https://www.mom.gov.sg/employment-practices/public-holidays", note: "Current MOM public-holiday listing for 2026; it now lists the Hari Raya dates without the earlier pending-confirmation note.", redistributionBasis: "Only independently structured factual holiday dates and names are included; no page text, graphics or table layout is reproduced." },
  { id: "sg-2027", organization: "Singapore Ministry of Manpower", url: "https://www.mom.gov.sg/newsroom/press-releases/2026/0618-public-holidays-for-2027", note: "Gazetted 2027 public holidays; holidays on rest days and replacement public holidays are identified by MOM.", redistributionBasis: "Only independently structured factual holiday dates and names are included; no page text, graphics or table layout is reproduced." },
  { id: "in-unavailable", organization: "Department of Personnel and Training, Government of India", url: "https://dopt.gov.in/", note: "No redistributable, authoritative 2026/2027 central-government calendar was verified for this release; no dates are bundled.", redistributionBasis: "No holiday records are redistributed." },
  { id: "jp-cao", organization: "Cabinet Office, Government of Japan", url: "https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html", note: "National holidays and statutory substitute holidays for 2026 and 2027; national scope.", redistributionBasis: "Only independently structured dates and names are included; no page wording or layout is reproduced." },
  { id: "de-laws", organization: "German Federal Ministry of Justice, legislation portal", url: "https://www.gesetze-im-internet.de/einigvtr/art_2.html", note: "Federal Unity Day is established in federal law; common dates are cross-checked against state statutory calendars. Regional statutory holidays are excluded.", redistributionBasis: "Statutory date and names are independently structured facts; no legislative text is reproduced." },
  { id: "de-land", organization: "German Federal Portal, Bavaria state calendar", url: "https://verwaltung.bund.de/leistungsverzeichnis/DE/leistung/99050026001000/herausgeber/BY-2848/region/09", note: "Official state list used to cross-check nationwide-common statutory dates; Bavarian-only dates are excluded.", redistributionBasis: "Only statutory date/name facts are independently structured; no page text or layout is copied." },
  { id: "fr-code", organization: "Légifrance", url: "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006902611/", note: "French Labour Code Article L3133-1; metropolitan national statutory holiday dates. Regional and overseas exceptions are excluded.", redistributionBasis: "Only statutory holiday names and independently computed dates are represented; no legislative text is reproduced." },
  { id: "ae-gov", organization: "UAE Government portal", url: "https://u.ae/information-and-services/public-holidays-and-religious-affairs/public-holidays", note: "Federal public-holiday categories and fixed dates; lunar dates are omitted pending official announcements.", redistributionBasis: "Only independently structured factual names and dates are included; no page prose or layout is reproduced." },
];

const coverageRows: HolidayCoverage[] = [];
function coverage(country: HolidayCountry, year: number, status: HolidayCoverage["status"], jurisdiction: string, note: string, sourceIds: string[]) {
  coverageRows.push({ country, year, status, verifiedOn: "2026-12-16", jurisdiction, note, sourceIds });
}

export const holidays: Holiday[] = [];
function add(country: HolidayCountry, year: number, date: string, name: string, classification: string, jurisdiction: string, sourceId: string, observed = false, observedFor?: string) {
  holidays.push({ id: `${country}-${date}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}${observed ? "-observed" : ""}`, country, date, name, classification, jurisdiction, sourceId, observed, ...(observedFor ? { observedFor } : {}) });
}

function nthWeekday(year: number, month: number, weekday: number, nth: number) {
  const first = new Date(year, month, 1).getDay();
  return 1 + ((weekday - first + 7) % 7) + 7 * (nth - 1);
}
function lastWeekday(year: number, month: number, weekday: number) {
  const last = new Date(year, month + 1, 0);
  return last.getDate() - ((last.getDay() - weekday + 7) % 7);
}
function easterSunday(year: number) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
function offsetDate(date: string, offset: number) {
  const [year, month, day] = date.split("-").map(Number);
  const value = new Date(year, month - 1, day + offset);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}
function fixed(country: HolidayCountry, year: number, items: readonly [string, string, string, string, boolean?, string?][], sourceId: string) {
  for (const [monthDay, name, classification, jurisdiction, observed, observedFor] of items) add(country, year, `${year}-${monthDay}`, name, classification, jurisdiction, sourceId, observed, observedFor ? `${year}-${observedFor}` : undefined);
}
function isGregorianDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

for (const year of [2026, 2027]) {
  const phSource = year === 2026 ? "ph-2026" : "ph-2027";
  if (year === 2026) {
    fixed("PH", year, [
      ["01-01", "New Year's Day", "Regular holiday", "Nationwide", false], ["02-17", "Chinese New Year", "Special non-working day", "Nationwide", false], ["02-25", "EDSA People Power Revolution Anniversary", "Special working day", "Nationwide", false],
      ["04-02", "Maundy Thursday", "Regular holiday", "Nationwide", false], ["04-03", "Good Friday", "Regular holiday", "Nationwide", false], ["04-04", "Black Saturday", "Special non-working day", "Nationwide", false], ["04-09", "Araw ng Kagitingan", "Regular holiday", "Nationwide", false],
      ["05-01", "Labor Day", "Regular holiday", "Nationwide", false], ["06-12", "Independence Day", "Regular holiday", "Nationwide", false], ["08-21", "Ninoy Aquino Day", "Special non-working day", "Nationwide", false], ["08-31", "National Heroes Day", "Regular holiday", "Nationwide", false],
      ["11-01", "All Saints' Day", "Special non-working day", "Nationwide", false], ["11-02", "All Souls' Day", "Additional special non-working day", "Nationwide", false], ["11-30", "Bonifacio Day", "Regular holiday", "Nationwide", false],
      ["12-08", "Feast of the Immaculate Conception", "Special non-working day", "Nationwide", false], ["12-24", "Christmas Eve", "Additional special non-working day", "Nationwide", false], ["12-25", "Christmas Day", "Regular holiday", "Nationwide", false], ["12-30", "Rizal Day", "Regular holiday", "Nationwide", false], ["12-31", "Last Day of the Year", "Special non-working day", "Nationwide", false],
    ], phSource);
    add("PH", year, "2026-03-20", "Eid'l Fitr", "Regular holiday", "Nationwide", "ph-eid-fitr-2026");
    add("PH", year, "2026-05-27", "Eid'l Adha", "Regular holiday", "Nationwide", "ph-eid-adha-2026");
    coverage("PH", year, "verified", "Nationwide proclaimed holidays", "All national dates announced for 2026 are included, including separately proclaimed Eid holidays. Local and regional proclamations are outside this coverage.", [phSource, "ph-eid-fitr-2026", "ph-eid-adha-2026"]);
  } else {
    fixed("PH", year, [
      ["01-01", "New Year's Day", "Regular holiday", "Nationwide", false], ["02-06", "Chinese New Year", "Additional special non-working day", "Nationwide", false], ["02-25", "EDSA People Power Revolution Anniversary", "Special working day", "Nationwide", false],
      ["03-25", "Maundy Thursday", "Regular holiday", "Nationwide", false], ["03-26", "Good Friday", "Regular holiday", "Nationwide", false], ["03-27", "Black Saturday", "Additional special non-working day", "Nationwide", false], ["04-09", "Araw ng Kagitingan", "Regular holiday", "Nationwide", false],
      ["05-01", "Labor Day", "Regular holiday", "Nationwide", false], ["06-12", "Independence Day", "Regular holiday", "Nationwide", false], ["08-21", "Ninoy Aquino Day", "Special non-working day", "Nationwide", false], ["08-30", "National Heroes Day", "Regular holiday", "Nationwide", false],
      ["11-01", "All Saints' Day", "Special non-working day", "Nationwide", false], ["11-02", "All Souls' Day", "Additional special non-working day", "Nationwide", false], ["11-30", "Bonifacio Day", "Regular holiday", "Nationwide", false], ["12-08", "Feast of the Immaculate Conception", "Special non-working day", "Nationwide", false], ["12-24", "Christmas Eve", "Additional special non-working day", "Nationwide", false], ["12-25", "Christmas Day", "Regular holiday", "Nationwide", false], ["12-30", "Rizal Day", "Regular holiday", "Nationwide", false], ["12-31", "Last Day of the Year", "Special non-working day", "Nationwide", false],
    ], phSource);
    coverage("PH", year, "partial", "Nationwide, excluding separately proclaimed Eid dates and local holidays", "Proclamation No. 1427 confirms the listed nationwide dates. Eid'l Fitr and Eid'l Adha remain pending separate proclamation; local holidays are not included.", [phSource]);
  }

  // Federal employees in the United States. Actual weekend dates are retained alongside observed dates.
  const us: [string, string][] = [
    [`${year}-01-${String(nthWeekday(year, 0, 1, 3)).padStart(2, "0")}`, "Birthday of Martin Luther King, Jr."],
    [`${year}-02-${String(nthWeekday(year, 1, 1, 3)).padStart(2, "0")}`, "Washington's Birthday"], [`${year}-05-${String(lastWeekday(year, 4, 1)).padStart(2, "0")}`, "Memorial Day"],
    [`${year}-06-19`, "Juneteenth National Independence Day"], [`${year}-07-04`, "Independence Day"], [`${year}-09-${String(nthWeekday(year, 8, 1, 1)).padStart(2, "0")}`, "Labor Day"],
    [`${year}-10-${String(nthWeekday(year, 9, 1, 2)).padStart(2, "0")}`, "Columbus Day"], [`${year}-11-11`, "Veterans Day"], [`${year}-11-${String(nthWeekday(year, 10, 4, 4)).padStart(2, "0")}`, "Thanksgiving Day"], [`${year}-12-25`, "Christmas Day"],
  ];
  for (const [date, name] of us) {
    add("US", year, date, name, "Federal holiday", "U.S. federal employees", "us-opm");
    const weekday = new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))).getDay();
    if (weekday === 6 || weekday === 0) add("US", year, weekday === 6 ? offsetDate(date, -1) : offsetDate(date, 1), name, "Federal observed day", "U.S. federal employees", "us-opm", true, date);
  }
  coverage("US", year, "verified", "U.S. federal employees", "Official federal schedule only; state, local, school, bank and private-employer holidays may differ.", ["us-opm"]);

  // England and Wales bank holidays only; constituent-country differences are not merged.
  const easter = easterSunday(year);
  const gbDates: [string, string][] = [[`${year}-01-01`, "New Year's Day"], [offsetDate(easter, -2), "Good Friday"], [offsetDate(easter, 1), "Easter Monday"], [`${year}-05-${String(nthWeekday(year, 4, 1, 1)).padStart(2, "0")}`, "Early May bank holiday"], [`${year}-05-${String(lastWeekday(year, 4, 1)).padStart(2, "0")}`, "Spring bank holiday"], [`${year}-08-${String(lastWeekday(year, 7, 1)).padStart(2, "0")}`, "Summer bank holiday"], [`${year}-12-25`, "Christmas Day"], [`${year}-12-26`, "Boxing Day"]];
  // The UK substitutes weekend Christmas/Boxing Day dates on the following weekdays.
  for (const [date, name] of gbDates) {
    const d = new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))).getDay();
    if ((name === "Christmas Day" || name === "Boxing Day") && (d === 0 || d === 6)) {
      add("GB", year, date, name, "Bank holiday", "England and Wales", "gb-gov");
      let observedDate = offsetDate(date, d === 6 ? 2 : 1);
      while (gbDates.some(([other]) => other === observedDate) || holidays.some((holiday) => holiday.country === "GB" && holiday.date === observedDate)) observedDate = offsetDate(observedDate, 1);
      add("GB", year, observedDate, `${name} (substitute day)`, "Substitute bank holiday", "England and Wales", "gb-gov", true, date);
    } else add("GB", year, date, name, "Bank holiday", "England and Wales", "gb-gov");
  }
  coverage("GB", year, "partial", "England and Wales", "Scotland and Northern Ireland have different bank-holiday schedules. This selection does not represent all UK jurisdictions.", ["gb-gov"]);

  // Common federal Labour Code holidays; regional holidays and local rules are excluded.
  const victoriaDay = 24 - ((new Date(year, 4, 24).getDay() + 6) % 7);
  const caDates: [string, string][] = [[`${year}-01-01`, "New Year's Day"], [offsetDate(easter, -2), "Good Friday"], [`${year}-05-${String(victoriaDay).padStart(2, "0")}`, "Victoria Day"], [`${year}-07-01`, "Canada Day"], [`${year}-09-${String(nthWeekday(year, 8, 1, 1)).padStart(2, "0")}`, "Labour Day"], [`${year}-09-30`, "National Day for Truth and Reconciliation"], [`${year}-10-${String(nthWeekday(year, 9, 1, 2)).padStart(2, "0")}`, "Thanksgiving Day"], [`${year}-11-11`, "Remembrance Day"], [`${year}-12-25`, "Christmas Day"], [`${year}-12-26`, "Boxing Day"]];
  for (const [date, name] of caDates) add("CA", year, date, name, "Federal-sector general holiday", "Federally regulated workplaces; provincial and territorial schedules differ", "ca-cra");
  coverage("CA", year, "partial", "Common federal-sector statutory holidays", "Provincial and territorial holidays and substitution rules vary. The CRA source includes selected exceptions for 2026; 2027 dates follow the federal statutory calendar, not a published CRA annual list.", ["ca-cra"]);

  // Australia: only the recurring dates shared nationwide, excluding state-specific substitutions.
  for (const [date, name] of [[`${year}-01-01`, "New Year's Day"], [`${year}-01-26`, "Australia Day"], [offsetDate(easter, -2), "Good Friday"], [offsetDate(easter, 1), "Easter Monday"], [`${year}-04-25`, "Anzac Day"], [`${year}-12-25`, "Christmas Day"], [`${year}-12-26`, "Boxing Day"]] as [string, string][]) add("AU", year, date, name, "National Employment Standards public holiday", "Nationwide date; state and territory substitutions vary", "au-fw");
  coverage("AU", year, "partial", "Nationwide common dates only", "Fair Work notes state and territory control public holidays. State-specific days, part-day holidays, regional holidays, and jurisdiction-dependent substitute days are not included.", ["au-fw"]);

  // New Zealand national public holidays, actual dates; conditional Mondayisation is separately labeled.
  const nz: [string, string][] = [[`${year}-01-01`, "New Year's Day"], [`${year}-01-02`, "Day after New Year's Day"], [`${year}-02-06`, "Waitangi Day"], [offsetDate(easter, -2), "Good Friday"], [offsetDate(easter, 1), "Easter Monday"], [`${year}-04-25`, "ANZAC Day"], [`${year}-06-${String(nthWeekday(year, 5, 1, 1)).padStart(2, "0")}`, "King's Birthday"], [year === 2026 ? `${year}-07-10` : `${year}-06-25`, "Matariki"], [`${year}-10-${String(nthWeekday(year, 9, 1, 4)).padStart(2, "0")}`, "Labour Day"], [`${year}-12-25`, "Christmas Day"], [`${year}-12-26`, "Boxing Day"]];
  for (const [date, name] of nz) {
    add("NZ", year, date, name, "National public holiday", "New Zealand nationwide; employee-specific observation rules apply", "nz-en");
    const d = new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))).getDay();
    if ((["Waitangi Day", "ANZAC Day"].includes(name) || ["New Year's Day", "Day after New Year's Day", "Christmas Day", "Boxing Day"].includes(name)) && (d === 0 || d === 6)) add("NZ", year, offsetDate(date, d === 6 ? 2 : 1), name, "Conditional observed date", "New Zealand nationwide; only if employee would not otherwise work on actual date", "nz-en", true, date);
  }
  coverage("NZ", year, "partial", "National public holidays; regional anniversary days excluded", "Dates are national. Weekend observation can depend on the employee's normal work pattern; the displayed conditional date is not universal. Regional anniversary days are excluded.", ["nz-en"]);

  coverage("IN", year, "unavailable", "Not available", "No verified redistributable authoritative dataset was established for this country and year; no holiday dates are bundled.", ["in-unavailable"]);

  coverage("DE", year, "partial", "Dates common across the Länder", "Common statutory holidays are shown. Länder-specific holidays and local rules are not included.", ["de-laws", "de-land"]);
  for (const [date, name] of [[`${year}-01-01`, "New Year's Day"], [offsetDate(easter, -2), "Good Friday"], [offsetDate(easter, 1), "Easter Monday"], [`${year}-05-01`, "Labour Day"], [offsetDate(easter, 39), "Ascension Day"], [offsetDate(easter, 50), "Whit Monday"], [`${year}-10-03`, "German Unity Day"], [`${year}-12-25`, "Christmas Day"], [`${year}-12-26`, "Second Day of Christmas"]] as [string, string][]) add("DE", year, date, name, "Nationwide statutory public holiday", "Nationwide; Länder may observe additional holidays", "de-laws");

  coverage("FR", year, "partial", "Metropolitan France common national dates", "National statutory holidays under Labour Code Article L3133-1 are shown. Alsace-Moselle and overseas departments have additional or different rules.", ["fr-code"]);
  const frDates: [string, string][] = [[`${year}-01-01`, "New Year's Day"], [offsetDate(easter, 1), "Easter Monday"], [`${year}-05-01`, "Labour Day"], [`${year}-05-08`, "Victory in Europe Day"], [offsetDate(easter, 39), "Ascension Day"], [offsetDate(easter, 50), "Whit Monday"], [`${year}-07-14`, "National Day"], [`${year}-08-15`, "Assumption Day"], [`${year}-11-01`, "All Saints' Day"], [`${year}-11-11`, "Armistice Day"], [`${year}-12-25`, "Christmas Day"]];
  for (const [date, name] of frDates) add("FR", year, date, name, "National statutory public holiday", "Metropolitan France, national list", "fr-code");

  // UAE fixed Gregorian holidays only. Lunar dates require official announcement.
  fixed("AE", year, [["01-01", "Gregorian New Year", "Federal public holiday", "Federal public and private sectors", false], ["12-02", "National Day", "Federal public holiday", "Federal public and private sectors", false], ["12-03", "National Day holiday", "Federal public holiday", "Federal public and private sectors", false]], "ae-gov");
  coverage("AE", year, "partial", "Federal fixed-date holidays", "Islamic holidays depend on moon sighting and are not assigned Gregorian dates here. Federal source notes holidays cannot be transferred when they fall on a weekend or another holiday.", ["ae-gov"]);
}

// Singapore dates are individually published by MOM. The 2026 religious dates were subject to confirmation.
fixed("SG", 2026, [["01-01", "New Year's Day", "Gazetted public holiday", "Nationwide", false], ["02-17", "Chinese New Year (first day)", "Gazetted public holiday", "Nationwide", false], ["02-18", "Chinese New Year (second day)", "Gazetted public holiday", "Nationwide", false], ["03-21", "Hari Raya Puasa", "Gazetted public holiday", "Nationwide", false], ["04-03", "Good Friday", "Gazetted public holiday", "Nationwide", false], ["05-01", "Labour Day", "Gazetted public holiday", "Nationwide", false], ["05-27", "Hari Raya Haji", "Gazetted public holiday", "Nationwide", false], ["05-31", "Vesak Day", "Gazetted public holiday", "Nationwide", false], ["06-01", "Vesak Day replacement", "Replacement public holiday", "Nationwide", true, "05-31"], ["08-09", "National Day", "Gazetted public holiday", "Nationwide", false], ["08-10", "National Day replacement", "Replacement public holiday", "Nationwide", true, "08-09"], ["11-08", "Deepavali", "Gazetted public holiday", "Nationwide", false], ["11-09", "Deepavali replacement", "Replacement public holiday", "Nationwide", true, "11-08"], ["12-25", "Christmas Day", "Gazetted public holiday", "Nationwide", false]], "sg-2026");
coverage("SG", 2026, "verified", "Nationwide, based on MOM's current public-holiday listing", "The current MOM calendar lists the 2026 Hari Raya dates and three replacement weekdays for Sunday holidays.", ["sg-2026"]);
fixed("SG", 2027, [["01-01", "New Year's Day", "Gazetted public holiday", "Nationwide", false], ["02-06", "Chinese New Year (first day)", "Gazetted public holiday", "Nationwide", false], ["02-07", "Chinese New Year (second day)", "Gazetted public holiday", "Nationwide", false], ["02-08", "Chinese New Year replacement", "Replacement public holiday", "Nationwide", true, "02-07"], ["03-10", "Hari Raya Puasa", "Gazetted public holiday", "Nationwide", false], ["03-26", "Good Friday", "Gazetted public holiday", "Nationwide", false], ["05-01", "Labour Day", "Gazetted public holiday", "Nationwide", false], ["05-17", "Hari Raya Haji", "Gazetted public holiday", "Nationwide", false], ["05-20", "Vesak Day", "Gazetted public holiday", "Nationwide", false], ["08-09", "National Day", "Gazetted public holiday", "Nationwide", false], ["10-28", "Deepavali", "Gazetted public holiday", "Nationwide", false], ["12-25", "Christmas Day", "Gazetted public holiday", "Nationwide", false]], "sg-2027");
coverage("SG", 2027, "verified", "Nationwide, gazetted public holidays", "MOM published all 11 dates. Replacement day for the second Chinese New Year day is included.", ["sg-2027"]);

// Japan's Cabinet Office publishes national holidays; dates below follow its 2026/27 schedule.
const japaneseHolidayRows: Record<number, [string, string][]> = {
  2026: [["01-01","New Year's Day"],["01-12","Coming of Age Day"],["02-11","National Foundation Day"],["02-23","Emperor's Birthday"],["03-20","Vernal Equinox Day"],["04-29","Showa Day"],["05-03","Constitution Memorial Day"],["05-04","Greenery Day"],["05-05","Children's Day"],["05-06","Constitution Memorial Day substitute holiday"],["07-20","Marine Day"],["08-11","Mountain Day"],["09-21","Respect for the Aged Day"],["09-22","Citizen's Holiday"],["09-23","Autumnal Equinox Day"],["10-12","Sports Day"],["11-03","Culture Day"],["11-23","Labor Thanksgiving Day"]],
  2027: [["01-01","New Year's Day"],["01-11","Coming of Age Day"],["02-11","National Foundation Day"],["02-23","Emperor's Birthday"],["03-21","Vernal Equinox Day"],["03-22","Substitute holiday"],["04-29","Showa Day"],["05-03","Constitution Memorial Day"],["05-04","Greenery Day"],["05-05","Children's Day"],["07-19","Marine Day"],["08-11","Mountain Day"],["09-20","Respect for the Aged Day"],["09-23","Autumnal Equinox Day"],["10-11","Sports Day"],["11-03","Culture Day"],["11-23","Labor Thanksgiving Day"]],
};
for (const [yearText, rows] of Object.entries(japaneseHolidayRows)) {
  const year = Number(yearText);
  for (const [date, name] of rows) add("JP", year, `${year}-${date}`, name, name.includes("substitute") || name.includes("Citizen") ? "Statutory holiday / substitute day" : "National public holiday", "Nationwide", "jp-cao", name.includes("substitute"), name === "Constitution Memorial Day substitute holiday" ? `${year}-05-03` : name === "Substitute holiday" ? `${year}-03-21` : undefined);
  coverage("JP", year, "verified", "Nationwide national holidays", "Dates are published by the Cabinet Office. The 2026/2027 list includes statutory substitute and citizen's holiday dates.", ["jp-cao"]);
}

export const holidayCoverage: readonly HolidayCoverage[] = coverageRows;

export function getMonthHolidays(country: string, year: number, month: number) {
  return holidays.filter((holiday) => holiday.country === country && holiday.date.startsWith(`${year}-${String(month + 1).padStart(2, "0")}-`)).sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

export function getHolidayCoverage(country: string, year: number) {
  return holidayCoverage.find((entry) => entry.country === country && entry.year === year);
}

export function validateHolidayData(data = { holidays, holidayCoverage, holidaySources }): string[] {
  const errors: string[] = [];
  const codes = new Set(holidayCountries.map(({ code }) => code));
  const sourceIds = new Set(data.holidaySources.map(({ id }) => id));
  const ids = new Set<string>();
  const coverageKeys = new Set<string>();
  if (sourceIds.size !== data.holidaySources.length || data.holidaySources.some((source) => {
    try {
      const url = new URL(source.url);
      return !source.id.trim() || !source.organization.trim() || !source.note.trim() || !source.redistributionBasis.trim() || url.protocol !== "https:";
    } catch {
      return true;
    }
  })) errors.push("Holiday sources must have unique identifiers, complete attribution and HTTPS URLs.");
  for (const entry of data.holidayCoverage) {
    const key = `${entry.country}-${entry.year}`;
    if (coverageKeys.has(key)) errors.push(`Duplicate coverage entry: ${key}`);
    coverageKeys.add(key);
  }
  for (const item of data.holidays) {
    const year = Number(item.date.slice(0, 4));
    if (!isGregorianDate(item.date)) errors.push(`Invalid Gregorian date: ${item.id}`);
    if (typeof item.id !== "string" || !item.id.trim() || !codes.has(item.country) || typeof item.name !== "string" || !item.name.trim() || typeof item.classification !== "string" || !item.classification.trim() || typeof item.jurisdiction !== "string" || !item.jurisdiction.trim() || typeof item.sourceId !== "string" || !sourceIds.has(item.sourceId)) errors.push(`Incomplete or unreferenced holiday record: ${item.id}`);
    if (ids.has(item.id)) errors.push(`Duplicate holiday identifier: ${item.id}`);
    const coverage = data.holidayCoverage.find((entry) => entry.country === item.country && entry.year === year);
    if (!coverage || coverage.status === "unavailable") errors.push(`Holiday has no available country/year coverage: ${item.id}`);
    if (coverage && !coverage.sourceIds.includes(item.sourceId)) errors.push(`Holiday source is missing from coverage metadata: ${item.id}`);
    if (item.country === "PH" && !["Regular holiday", "Special non-working day", "Additional special non-working day", "Special working day"].includes(item.classification)) errors.push(`Invalid Philippine classification: ${item.id}`);
    if (item.observedFor && (typeof item.observedFor !== "string" || !isGregorianDate(item.observedFor) || item.observedFor.slice(0, 4) !== String(year))) errors.push(`Invalid observed-date reference: ${item.id}`);
    ids.add(item.id);
  }
  for (const country of holidayCountries) for (const year of [2026, 2027]) if (!coverageKeys.has(`${country.code}-${year}`)) errors.push(`Missing coverage entry: ${country.code}-${year}`);
  for (const entry of data.holidayCoverage) {
    if (!codes.has(entry.country) || ![2026, 2027].includes(entry.year) || !/^\d{4}-\d{2}-\d{2}$/.test(entry.verifiedOn) || entry.sourceIds.length === 0 || !entry.sourceIds.every((id) => sourceIds.has(id)) || !entry.jurisdiction.trim() || !entry.note.trim()) errors.push(`Invalid coverage metadata: ${entry.country}-${entry.year}`);
  }
  return errors;
}

/** Returns Monday-first cells for a local Gregorian month without parsing UTC dates. */
export function calendarMonthDays(year: number, month: number): CalendarDay[] {
  if (!Number.isInteger(year) || year < 100 || year > 9999 || !Number.isInteger(month) || month < 0 || month > 11) {
    throw new RangeError("Calendar month must use a year from 100 to 9999 and a zero-based month from 0 to 11.");
  }
  const days = new Date(year, month + 1, 0).getDate();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const cells = Math.ceil((offset + days) / 7) * 7;
  return Array.from({ length: cells }, (_, index) => {
    const day = index - offset + 1;
    if (day < 1 || day > days) return null;
    const date = `${year.toString().padStart(4, "0")}-${(month + 1).toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
    return { day, date };
  });
}
