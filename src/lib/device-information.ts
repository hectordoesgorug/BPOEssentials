export const unavailableValue = "Unavailable";

export function browserIdentity(agent: string) {
  const patterns: [string, RegExp][] = [
    ["Edge", /Edg(?:A|iOS)?\/([\d.]+)/], ["Firefox", /(?:Firefox|FxiOS)\/([\d.]+)/],
    ["Chrome", /(?:Chrome|CriOS)\/([\d.]+)/], ["Safari", /Version\/([\d.]+).*Safari/],
  ];
  for (const [name, pattern] of patterns) {
    const match = agent.match(pattern);
    if (match) return name + " " + match[1];
  }
  return unavailableValue;
}

export function operatingSystem(agent: string, platform = "") {
  if (/Android/i.test(agent)) return "Android";
  if (/iPhone|iPad|iPod/i.test(agent) || (/Mac/i.test(platform) && /Mobile/i.test(agent))) return "iOS / iPadOS";
  if (/Windows/i.test(agent)) return "Windows";
  if (/Mac OS|Macintosh/i.test(agent)) return "macOS";
  if (/CrOS/i.test(agent)) return "ChromeOS";
  if (/Linux/i.test(agent)) return "Linux";
  return unavailableValue;
}

export function formatBytes(value?: number) {
  if (value === undefined || !Number.isFinite(value) || value < 0) return unavailableValue;
  if (value < 1024) return value + " B";
  const power = Math.min(4, Math.floor(Math.log(value) / Math.log(1024)));
  return (value / 1024 ** power).toFixed(1) + " " + ["B", "KiB", "MiB", "GiB", "TiB"][power];
}

export type ReportGroup = { title: string; entries: [string, string][] };
export async function deviceReport(): Promise<ReportGroup[]> {
  const nav = navigator as Navigator & { deviceMemory?: number; userAgentData?: { platform?: string } };
  let renderer = unavailableValue, usage = unavailableValue, quota = unavailableValue, zone = unavailableValue;
  try {
    const gl = document.createElement("canvas").getContext("webgl");
    if (gl) { renderer = String(gl.getParameter(gl.RENDERER) || unavailableValue); gl.getExtension("WEBGL_lose_context")?.loseContext(); }
  } catch { /* Browser may deny graphics access. */ }
  try {
    const estimate = await nav.storage?.estimate();
    usage = formatBytes(estimate?.usage); quota = formatBytes(estimate?.quota);
  } catch { /* Storage estimates can be denied independently. */ }
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || unavailableValue; } catch { /* Time zone unavailable. */ }
  const dimensions = (w: number, h: number) => w > 0 && h > 0 ? w + " × " + h : unavailableValue;
  return [
    { title: "System", entries: [
      ["Operating system (browser estimate)", operatingSystem(nav.userAgent, nav.platform)],
      ["Browser (reported)", browserIdentity(nav.userAgent)],
      ["Logical processors (reported)", nav.hardwareConcurrency ? String(nav.hardwareConcurrency) : unavailableValue],
      ["Device memory (approximate)", nav.deviceMemory ? nav.deviceMemory + " GiB" : unavailableValue],
      ["Graphics renderer (browser-exposed)", renderer],
    ] },
    { title: "Display", entries: [
      ["Screen (CSS pixels)", dimensions(screen.width, screen.height)],
      ["Viewport (CSS pixels)", dimensions(window.innerWidth, window.innerHeight)],
      ["Device pixel ratio", String(window.devicePixelRatio || unavailableValue)],
    ] },
    { title: "Website storage and environment", entries: [
      ["Website storage usage (estimate)", usage], ["Website storage quota (estimate)", quota],
      ["Language", nav.language || unavailableValue], ["Time zone", zone],
    ] },
  ];
}
export function reportText(groups: ReportGroup[]) {
  return groups.map(group => group.title + "\n" + group.entries.map(([key, value]) => key + ": " + value).join("\n")).join("\n\n");
}
