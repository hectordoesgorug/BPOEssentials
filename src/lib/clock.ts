export const cityLimit = 20;
export const cities: readonly { id: string; name: string; zone: string }[] = [
  { id: "manila", name: "Manila", zone: "Asia/Manila" },
  { id: "singapore", name: "Singapore", zone: "Asia/Singapore" },
  { id: "hong-kong", name: "Hong Kong", zone: "Asia/Hong_Kong" },
  { id: "tokyo", name: "Tokyo", zone: "Asia/Tokyo" },
  { id: "seoul", name: "Seoul", zone: "Asia/Seoul" },
  { id: "taipei", name: "Taipei", zone: "Asia/Taipei" },
  { id: "kuala-lumpur", name: "Kuala Lumpur", zone: "Asia/Kuala_Lumpur" },
  { id: "bangkok", name: "Bangkok", zone: "Asia/Bangkok" },
  { id: "jakarta", name: "Jakarta", zone: "Asia/Jakarta" },
  { id: "mumbai", name: "Mumbai", zone: "Asia/Kolkata" },
  { id: "kathmandu", name: "Kathmandu", zone: "Asia/Kathmandu" },
  { id: "dubai", name: "Dubai", zone: "Asia/Dubai" },
  { id: "london", name: "London", zone: "Europe/London" },
  { id: "dublin", name: "Dublin", zone: "Europe/Dublin" },
  { id: "paris", name: "Paris", zone: "Europe/Paris" },
  { id: "berlin", name: "Berlin", zone: "Europe/Berlin" },
  { id: "amsterdam", name: "Amsterdam", zone: "Europe/Amsterdam" },
  { id: "madrid", name: "Madrid", zone: "Europe/Madrid" },
  { id: "johannesburg", name: "Johannesburg", zone: "Africa/Johannesburg" },
  { id: "new-york", name: "New York", zone: "America/New_York" },
  { id: "chicago", name: "Chicago", zone: "America/Chicago" },
  { id: "denver", name: "Denver", zone: "America/Denver" },
  { id: "los-angeles", name: "Los Angeles", zone: "America/Los_Angeles" },
  { id: "toronto", name: "Toronto", zone: "America/Toronto" },
  { id: "vancouver", name: "Vancouver", zone: "America/Vancouver" },
  { id: "mexico-city", name: "Mexico City", zone: "America/Mexico_City" },
  { id: "sao-paulo", name: "São Paulo", zone: "America/Sao_Paulo" },
  { id: "perth", name: "Perth", zone: "Australia/Perth" },
  { id: "sydney", name: "Sydney", zone: "Australia/Sydney" },
  { id: "auckland", name: "Auckland", zone: "Pacific/Auckland" },
];

export function clockFormatter(timeZone: string) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone, timeZoneName: "longOffset", hourCycle: "h23",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
      weekday: "short", month: "short", day: "numeric", year: "numeric",
    });
  } catch {
    return null;
  }
}

export function clockReading(formatter: Intl.DateTimeFormat, instant: Date, format: "12h" | "24h") {
  const parts = Object.fromEntries(formatter.formatToParts(instant).map(({ type, value }) => [type, value]));
  const hour = Number(parts.hour);
  const displayHour = format === "12h" ? hour % 12 || 12 : parts.hour;
  const suffix = format === "12h" ? (hour < 12 ? " AM" : " PM") : "";
  return {
    time: `${displayHour}:${parts.minute}:${parts.second}${suffix}`,
    date: `${parts.weekday}, ${parts.month} ${parts.day}, ${parts.year}`,
    offset: "UTC" + (parts.timeZoneName.replace(/^GMT/, "") || "+00:00"),
    day: hour >= 6 && hour < 18,
  };
}
