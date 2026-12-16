# Holiday Calendar data coverage

**Coverage checked:** 2026-12-16  
**Supported calendar years:** 2026 and 2027  
**Runtime data source:** None. Holiday dates are bundled with the application.

The calendar stores Gregorian date-only records, source IDs and country/year coverage metadata in `src/lib/holiday-calendar.ts`. Country and month selection are temporary. No holiday preference or history is written to IndexedDB, localStorage or backups.

Holiday dates have a red surface in both themes. Hover, focus or select a highlighted date to see all names for that date, including observed or replacement details. The monthly list retains sources and coverage information.

## Coverage matrix

“Verified” means the listed dates and the stated jurisdiction are supported by the linked official schedule. “Partial” means the displayed subset has verified sources but does not represent every applicable regional rule, employee schedule or later announcement. “Unavailable” means no dates are supplied; it never means there are no holidays.

| Country | 2026 | 2027 | Scope and limitation |
| --- | --- | --- | --- |
| Philippines | Verified | Partial | Nationwide proclamations. The 2026 Eid dates were separately proclaimed and included. The 2027 Eid dates were still pending; local proclamations are excluded. |
| United States | Verified | Verified | U.S. federal employee schedule only; state, local, bank and private-employer calendars differ. Actual dates and federal observed days are separate records. |
| United Kingdom | Partial | Partial | England and Wales bank holidays only. Scotland and Northern Ireland are not represented. |
| Canada | Partial | Partial | Selected federally regulated workplace general holidays. Provincial and territorial dates and substitutions differ. The 2027 dates follow the federal statutory schedule; CRA did not publish the same year table in the checked source. |
| Australia | Partial | Partial | Common national Employment Standards dates only. State and territory holidays, part-day holidays, regional dates and variable substitutions are excluded. |
| New Zealand | Partial | Partial | National public holidays; regional anniversary days are excluded. Some observed dates depend on the employee’s usual work pattern and are labeled conditional. |
| Singapore | Verified | Verified | MOM’s published 11 public holidays. Where an actual holiday falls on a rest day, the replacement-date rule can depend on the employee’s rest day; the UI labels replacement dates and gives their actual-date reference. |
| India | Unavailable | Unavailable | No authoritative, redistributable 2026/2027 central-government calendar was verified for this release. No dates are bundled. State schedules also differ. |
| Japan | Verified | Verified | Cabinet Office national holidays and statutory substitute/citizen’s holidays. |
| Germany | Partial | Partial | Dates common across the Länder. State and local holidays, including regional religious holidays, are excluded. |
| France | Partial | Partial | Metropolitan national statutory holidays. Alsace-Moselle and overseas departments have additional or different rules. |
| United Arab Emirates | Partial | Partial | Fixed Gregorian federal dates only. Islamic holidays are omitted until an official Gregorian date is announced. |

The displayed year is checked independently from the currently selected month. Years outside 2026–2027 show unavailable coverage. If a year/month has verified coverage but no included holiday, the interface says there are no listed dates **within that scope**; it does not claim that no local or employer-specific holidays exist.

## Source ledger and redistribution review

All records were checked on 2026-12-16. The data contain independently structured factual names, dates, classifications, observed-date links and jurisdiction labels. No source prose, logos, images or table layout is bundled. Official links remain visible in the calendar. Where a source’s page does not state a broad reuse license, this implementation does not infer that government publication alone grants one; it uses only the individual factual fields needed for the approved schedule. The license/rights position should be rechecked before expanding any source into a larger copied dataset.

| Source | Data used | Redistribution basis and limits |
| --- | --- | --- |
| [Philippines Proclamation No. 1006](https://pco.gov.ph/wp-content/uploads/2025/09/20250903-PROC-1006-FRM.pdf.pdf) and separate [Eid’l Fitr](https://pco.gov.ph/news_releases/palace-declares-march-20-regular-holiday-nationwide-for-eidl-fitr/) and [Eid’l Adha](https://pco.gov.ph/news_releases/palace-declares-may-27-as-a-regular-holiday-for-eidl-adha-observance/) proclamations | 2026 nationwide dates and classifications | Independently structured facts; no proclamation layout or descriptive prose copied. |
| [Philippines Proclamation No. 1427](https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/7/102791) | 2027 nationwide dates and classifications | Independently structured facts; Eid dates are explicitly still awaiting separate proclamation. |
| [U.S. Office of Personnel Management](https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/) | 2026 and 2027 federal employee holidays and observation | U.S. government copyright rules have territorial and third-party exceptions. Only independently structured factual dates and names are included; no page text or design is copied. |
| [GOV.UK bank holidays](https://www.gov.uk/bank-holidays) | 2026 and 2027 England and Wales dates | GOV.UK states that most GOV.UK content is available under the [Open Government Licence](https://www.gov.uk/help/terms-conditions), subject to its exceptions. Attribution is provided; the dataset is limited to England and Wales. |
| [Canada Revenue Agency public holidays](https://www.canada.ca/en/revenue-agency/services/tax/public-holidays.html) and the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada/) | CRA’s 2026 public holiday dates and the selected federal statutory schedule | Government of Canada information offered under its Open Government Licence may be reused with attribution. The page’s published provincial exceptions are not generalized; 2027 dates are derived from the federal statutory schedule and marked partial. |
| [Australian Fair Work Ombudsman](https://www.fairwork.gov.au/employment-conditions/public-holidays) | Common Employment Standards public-holiday dates | Dates and names are structured independently from statutory/common-day facts; no page text or layout is copied. State and territory-specific rules are excluded. |
| [Employment New Zealand](https://www.employment.govt.nz/leave-and-holidays/public-holidays/public-holidays-and-anniversary-dates) | 2026 and 2027 national public holidays, actual dates and conditional observed dates | Dates and names are structured independently; no page text or layout is copied. The source itself notes employee-specific observation and regional anniversary variation. |
| Singapore [2026 current holiday list](https://www.mom.gov.sg/employment-practices/public-holidays) and [2027 release](https://www.mom.gov.sg/newsroom/press-releases/2026/0618-public-holidays-for-2027) | MOM’s nationally gazetted schedules and replacement-day information | Independently structured factual dates and names; no page text, graphics or arrangement copied. The source records any employee rest-day qualification. |
| [Department of Personnel and Training, India](https://dopt.gov.in/) | No records | Source discovery did not establish both an authoritative 2026/2027 central schedule and redistribution terms suitable for bundling. This country/year data is therefore unavailable. |
| [Cabinet Office of Japan](https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html) | 2026 and 2027 national holidays | Independently structured date/name facts; no source wording or layout is copied. |
| [German Federal Ministry of Justice, Unity Treaty](https://www.gesetze-im-internet.de/einigvtr/art_2.html) and [Bavaria’s official state calendar](https://verwaltung.bund.de/leistungsverzeichnis/DE/leistung/99050026001000/herausgeber/BY-2848/region/09) | 2026 and 2027 dates common across the Länder | Federal law establishes German Unity Day; common statutory dates are cross-checked against the Land calendar. Statutory names and dates are independently structured, with no legal text copied. State-level differences are excluded. |
| [Légifrance, Labour Code Article L3133-1](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006902611/) | Metropolitan national statutory holiday names and dates | Only statutory names and independently calculated Gregorian dates are represented; no legislative text is reproduced. Regional and overseas exceptions are disclosed. |
| [UAE Government public holidays](https://u.ae/information-and-services/public-holidays-and-religious-affairs/public-holidays) | Fixed Gregorian public holidays and the statutory holiday categories | Independently structured factual names and dates; no page prose or layout is copied. Lunar dates remain excluded until officially announced. |

No separate third-party software, dataset, font or imagery is included for this feature. Attribution and coverage notes appear in the product and this document. The sources are not legal advice or a guarantee that every employer grants a day off.

## Updating the bundled data

1. Review each linked official source and the applicable reuse terms. Use primary proclamations, statutory calendars or the responsible employment authority; do not substitute an unofficial calendar.
2. Record the verification date, exact jurisdiction, source URL, classification, actual date, observed date and any announcement or rest-day qualification. Keep unconfirmed lunar or proclamation dates omitted.
3. Update source and country/year coverage metadata beside the structured records. Do not set a country/year to verified until its stated scope has been checked; keep documented exclusions partial.
4. Run `validateHolidayData()` in tests and add regression cases for the new source/date, duplicate IDs, date validity, same-day records and observed-date links. Check the calendar in a negative and positive device time zone, then run the full checks in the refinement handover.
5. Review the interface’s coverage text and source links, README, architecture, this record and test plan together. Do not fetch or install holiday data at runtime.
