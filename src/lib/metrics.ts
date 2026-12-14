import { integer } from "./schedule";

export const metrics = [
  ["Average Handle Time (AHT)", "Total talk|Total hold|Total after-contact work|Handled contacts", "tttc", "Seconds handling each contact, including all hold and wrap-up time."],
  ["Average Talk Time (ATT)", "Total talk|Handled contacts", "tc", "Seconds of conversation per handled contact, excluding holds and wrap-up."],
  ["Average Hold Time", "Total hold|Contacts placed on hold", "tc", "Seconds per held contact. Combine all holds, excluding queue time."],
  ["Average After-Call Work (ACW)", "Total after-contact work|Handled contacts", "tc", "Seconds of wrap-up per contact, including contacts with none."],
  ["Customer Satisfaction (CSAT)", "Satisfied responses|Valid responses", "cc", "Share meeting your satisfaction cutoff."],
  ["First Contact Resolution (FCR)", "First-contact resolutions|Eligible contacts", "cc", "Share resolved on first contact under your repeat-contact policy."],
  ["Net Promoter Score (NPS)", "Promoters (9–10)|Passives (7–8)|Detractors (0–6)", "ccc", "Score from −100 to +100 points. Include passives in valid responses."],
  ["Service Level", "Eligible contacts answered within threshold|Eligible offered contacts|Wait threshold", "cct", "Share answered at or before the threshold. Exclude other queue removals."],
  ["Abandonment Rate", "Abandoned contacts|Offered contacts", "cc", "Share of offers ended by the customer before answer."],
  ["Average Speed of Answer (ASA)", "Total queue wait for answered contacts|Answered contacts", "tc", "Seconds waiting for answer. Exclude abandoned waits."],
  ["Occupancy", "Handling time|Available idle time", "tt", "Share of handling plus idle time spent handling. Avoid overlapping time."],
  ["Schedule Adherence", "Time in adherence|Scheduled measured time", "tt", "Share of measured schedule spent in the expected activity."],
  ["Shrinkage", "Unavailable scheduled time|Total scheduled time", "tt", "Share of scheduled time unavailable for contact work."],
  ["Quality Assurance Score", "Earned points|Applicable maximum points", "pp", "Share of applicable points earned. Exclude inapplicable questions and bonus points."],
  ["Contacts per Hour", "Handled contacts|Productive time", "ct", "Contacts handled per productive hour, using your productive-time policy."],
  ["Conversion Rate", "Successful conversions|Eligible opportunities", "cc", "Share converted. Count at most one success per opportunity."],
];
export function unit(i: number) {
  return i < 4 || i === 9 ? "seconds" : i === 6 ? "points" : i === 14 ? "contacts/hour" : "%";
}
export function formula(i: number, values = metrics[i][1].split("|")) {
  const [a, b, c, d] = values;
  if (i === 0) return "(" + a + " + " + b + " + " + c + ") ÷ " + d;
  if (i === 6) return "(" + a + " − " + c + ") ÷ (" + a + " + " + b + " + " + c + ") × 100";
  if (i === 10) return a + " ÷ (" + a + " + " + b + ") × 100";
  if (i === 14) return a + " ÷ (" + b + " ÷ 3,600)";
  return a + " ÷ " + b + (unit(i) === "%" ? " × 100" : "");
}
function parse(raw: string, kind: string) {
  if (kind === "p") {
    if (!/^\d+(\.\d{1,2})?$/.test(raw) || Number(raw) > 1000000) throw Error("Enter 0–1,000,000 points with up to two decimals.");
    const [whole, fraction = ""] = raw.split(".");
    return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  }
  if (!/^\d+$/.test(raw) && !(kind === "t" && /^\d+:[0-5]\d:[0-5]\d$/.test(raw))) throw Error("Enter nonnegative whole counts or durations in seconds or H:MM:SS.");
  if (kind === "c") return integer(raw, 0, 1e9);
  const seconds = raw.split(":").reduce((v, part) => v * 60 + Number(part), 0);
  if (seconds > 3.6e9) throw Error("Use at most 1,000,000 hours.");
  return seconds;
}
export function metric(i: number, inputs: string[]) {
  const kinds = metrics[i][2];
  const numbers = Array.from(kinds, (k, j) => parse(inputs[j]?.trim() ?? "", k));
  const [a, b, c, d] = numbers;
  if (i === 2 && !a) throw Error("Held contacts require positive hold time.");
  if (i === 7 && !c) throw Error("Enter a positive threshold.");
  const top = i === 0 ? a + b + c : i === 6 ? a - c : i === 14 ? a * 3600 : a;
  const bottom = i === 0 ? d : i === 6 ? a + b + c : i === 10 ? a + b : b;
  if (!bottom) throw Error("The denominator must be positive.");
  if (unit(i) === "%" && top > bottom) throw Error("The subset cannot exceed the total.");
  // Scaled values stay below Number.MAX_SAFE_INTEGER for every supported field.
  const scaled = Math.abs(top) * (unit(i) === "%" || i === 6 ? 10000 : 100);
  const remainder = scaled % bottom;
  const rounded = (scaled - remainder) / bottom + Number(2 * remainder >= bottom);
  const result = (top < 0 && rounded ? "-" : "") + (rounded / 100).toFixed(2);
  const values = numbers.map((v, j) => String(kinds[j] === "p" ? v / 100 : v));
  return { result, expression: formula(i, values) };
}
