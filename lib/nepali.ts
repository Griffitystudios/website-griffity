// Bikram Sambat dates. Used on the server and in the browser.
// Days in each month from 2070 on. Years that are not printed in the official patro yet follow the usual forecast.
const table = `31 31 31 32 31 31 29 30 30 29 30 30|31 31 32 31 31 31 30 29 30 29 30 30|31 32 31 32 31 30 30 29 30 29 30 30|31 32 31 32 31 30 30 30 29 29 30 31|31 31 31 32 31 31 30 29 30 29 30 30|31 31 32 31 31 31 30 29 30 29 30 30|31 32 31 32 31 30 30 30 29 29 30 30|31 32 31 32 31 30 30 30 29 30 29 31|31 31 31 32 31 31 30 29 30 29 30 30|31 31 32 31 31 31 30 29 30 29 30 30|31 32 31 32 31 30 30 30 29 29 30 30|31 32 31 32 31 30 30 30 29 30 29 31|31 31 32 31 31 31 30 29 30 29 30 30|31 31 32 31 31 31 30 29 30 29 30 30|31 31 32 31 31 30 30 30 29 30 30 30|31 32 31 32 30 31 30 30 29 30 30 30|30 32 31 32 31 30 30 30 29 30 30 30|31 31 32 31 31 31 30 30 29 30 30 30|30 31 32 32 30 31 30 30 29 30 30 30|30 32 31 32 31 30 30 30 29 30 30 30`.split("|").map((y) => y.split(" ").map(Number));
const FIRST = 2070, START = Date.UTC(2013, 3, 14), DAY = 86_400_000;
export const npYears = table.map((_, i) => FIRST + i);

export const npMonths = ["बैशाख", "जेठ", "असार", "साउन", "भदौ", "असोज", "कात्तिक", "मंसिर", "पौष", "माघ", "फागुन", "चैत"];
export const npMonthsEn = ["Baisakh", "Jestha", "Asar", "Shrawan", "Bhadra", "Ashwin", "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra"];
const npDays = ["आइतबार", "सोमबार", "मंगलबार", "बुधबार", "बिहीबार", "शुक्रबार", "शनिबार"];
export const npDigits = (value: string | number) => String(value).replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]);
export const npLength = (y: number, m: number) => table[y - FIRST]?.[m - 1] ?? 0;

export type Bs = { y: number; m: number; d: number };
const time = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
/** 2026-12-30 is 15 Poush 2083. Nothing for years outside the table. */
export function toBs(iso: string): Bs | null {
  let left = Math.round((time(iso) - START) / DAY);
  if (!(left >= 0)) return null;
  for (let y = 0; y < table.length; y++) for (let m = 0; m < 12; m++) { if (left < table[y][m]) return { y: FIRST + y, m: m + 1, d: left + 1 }; left -= table[y][m]; }
  return null;
}
export function fromBs({ y, m, d }: Bs): string | null {
  if (!npLength(y, m) || d < 1 || d > npLength(y, m)) return null;
  let days = d - 1;
  for (let i = 0; i < y - FIRST; i++) days += table[i].reduce((a, b) => a + b, 0);
  for (let i = 0; i < m - 1; i++) days += table[y - FIRST][i];
  return new Date(START + days * DAY).toISOString().slice(0, 10);
}

export const npWeekday = (iso: string) => npDays[new Date(time(iso)).getUTCDay()];
export const npDate = (iso: string, withDay = false) => { const b = toBs(iso); return b ? `${withDay ? `${npWeekday(iso)}, ` : ""}${npDigits(b.d)} ${npMonths[b.m - 1]} ${npDigits(b.y)}` : ""; };
export const enDate = (iso: string, withDay = false, short = false) => new Date(time(iso)).toLocaleDateString("en-GB", { ...(withDay && { weekday: short ? "short" : "long" }), day: "numeric", month: short ? "short" : "long", year: "numeric", timeZone: "UTC" }).replace(/^(\w+) (?=\d)/, "$1, ");

/** How a date is written on a paper: which calendar, and with the day of the week or not */
export const dateStyles = ["en", "en+day", "np", "np+day", "both", "both+day"] as const;
export type DateStyle = (typeof dateStyles)[number];
export const asStyle = (value: unknown, first: DateStyle = "en"): DateStyle => dateStyles.find((s) => s === value) ?? first;
export function dateParts(iso: string, style: DateStyle, short = false): [string, string] {
  const [which, day] = style.split("+"), withDay = Boolean(day);
  const en = enDate(iso, withDay, short), np = npDate(iso, withDay);
  return which === "en" || !np ? [en, ""] : which === "np" ? [np, ""] : [en, np];
}
/** Wednesday, 30 December 2026 (बुधबार, १५ पौष २०८३) */
export const dateLine = (iso: string, style: DateStyle) => { const [a, b] = dateParts(iso, style); return b ? `${a} (${b})` : a; };
