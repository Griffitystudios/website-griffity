// Which festival is on, on which day. No database here, so screens in the browser can use it too.

export const festivals = [
  { key: "dashain", name: "Dashain" }, { key: "tihar", name: "Tihar" }, { key: "kukur", name: "Kukur Tihar" }, { key: "teej", name: "Teej" }, { key: "indra", name: "Indra Jatra" }, { key: "chhath", name: "Chhath" },
  { key: "holi", name: "Holi" }, { key: "baisakh", name: "Nepali New Year" }, { key: "maghe", name: "Maghe Sankranti" }, { key: "lhosar", name: "Lhosar" }, { key: "buddha", name: "Buddha Jayanti" },
  { key: "eid", name: "Eid" }, { key: "newyear", name: "New Year" }, { key: "lunar", name: "Lunar New Year" }, { key: "christmas", name: "Christmas" }, { key: "easter", name: "Easter" },
  { key: "valentine", name: "Valentine's Day" }, { key: "women", name: "International Women's Day" }, { key: "earth", name: "Earth Day" }, { key: "halloween", name: "Halloween" }, { key: "thanks", name: "Thanksgiving" },
  { key: "anniversary", name: "Griffity anniversary" },
] as const;
export type FestivalKey = (typeof festivals)[number]["key"];
export const isFestival = (key: unknown): key is FestivalKey => festivals.some((f) => f.key === key);
export const nameOf = (key: FestivalKey) => festivals.find((f) => f.key === key)!.name;

/** `day` to `last` is the festival itself, `from` to `to` is when it shows. `moves` means the date has to be checked every year. */
export type Showing = { id: string; key: FestivalKey; name: string; day: string; last: string; from: string; to: string; moves: boolean; changed: boolean };
export type Mode = "auto" | "on" | "off";
export type State = { modes: Partial<Record<FestivalKey, { mode: Mode; until: string; at: number }>>; dates: Record<string, { from: string; to: string }>; checked: string[]; /** The year Griffity started, for the number on the cake */ started: number; /** Years someone wrote by hand. `of` is the year it would have been, so an old one never stays by mistake. */ years?: Partial<Record<YearKey, { value: string; of: string }>> };
export const empty: State = { modes: {}, dates: {}, checked: [], started: 2023 };
/** The two drawings that are a year */
export type YearKey = "newyear" | "baisakh";
export const isYearKey = (key: unknown): key is YearKey => key === "newyear" || key === "baisakh";

export const shift = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

// Festivals that follow the moon or the Nepali calendar, month and day of the first and last day.
// Worked out from the moon and the sun over Kathmandu, and the same as the published holidays of 2026 and 2027.
// Later years can differ by a day from the official patro, so /office asks someone to check each one.
type Moving = Partial<Record<FestivalKey, string[]>>;
const moving: Record<number, Moving> = {
  2026: { lhosar: ["Tamu Lhosar 12-30"] },
  2027: { maghe: ["01-15"], lunar: ["02-06"], lhosar: ["Sonam Lhosar 02-07", "Gyalpo Lhosar 03-09", "Tamu Lhosar 12-30"], eid: ["Eid ul-Fitr 03-10 03-11", "Eid ul-Adha 05-16 05-17"], holi: ["03-21 03-22"], baisakh: ["04-14"], buddha: ["05-20"], teej: ["09-03"], indra: ["09-12 09-20"], dashain: ["09-30 10-15"], tihar: ["10-27 10-31"], kukur: ["10-28"], chhath: ["11-03 11-04"] },
  2028: { maghe: ["01-15"], lunar: ["01-26"], lhosar: ["Sonam Lhosar 01-27", "Gyalpo Lhosar 02-26", "Tamu Lhosar 12-30"], eid: ["Eid ul-Fitr 02-27 02-28", "Eid ul-Adha 05-05 05-06"], holi: ["03-10 03-11"], baisakh: ["04-13"], buddha: ["05-08"], teej: ["08-22"], indra: ["08-31 09-08"], dashain: ["09-19 10-03"], tihar: ["10-16 10-19"], kukur: ["10-17"], chhath: ["10-22 10-23"] },
  2029: { maghe: ["01-14"], lunar: ["02-13"], lhosar: ["Sonam Lhosar 01-15", "Gyalpo Lhosar 02-14", "Tamu Lhosar 12-30"], eid: ["Eid ul-Fitr 02-15 02-16", "Eid ul-Adha 04-24 04-25"], holi: ["02-28 03-01"], baisakh: ["04-14"], buddha: ["05-27"], teej: ["09-11"], indra: ["09-19 09-26"], dashain: ["10-08 10-22"], tihar: ["11-04 11-07"], kukur: ["11-05"], chhath: ["11-10 11-11"] },
  2030: { maghe: ["01-14"], lunar: ["02-03"], lhosar: ["Sonam Lhosar 02-03", "Gyalpo Lhosar 03-05", "Tamu Lhosar 12-31"], eid: ["Eid ul-Fitr 02-05 02-06", "Eid ul-Adha 04-14 04-15"], holi: ["03-18 03-19"], baisakh: ["04-14"], buddha: ["05-17"], teej: ["08-31"], indra: ["09-09 09-15"], dashain: ["09-28 10-11"], tihar: ["10-25 10-28"], kukur: ["10-25"], chhath: ["10-31 11-01"] },
  2031: { maghe: ["01-15"], lunar: ["01-23"], lhosar: ["Sonam Lhosar 01-24", "Gyalpo Lhosar 02-22", "Tamu Lhosar 12-31"], eid: ["Eid ul-Fitr 01-25 01-26", "Eid ul-Adha 04-03 04-04"], holi: ["03-08 03-09"], baisakh: ["04-15"], buddha: ["05-07"], teej: ["09-19"], indra: ["09-28 10-04"], dashain: ["10-17 10-30"], tihar: ["11-12 11-16"], kukur: ["11-13"], chhath: ["11-19 11-20"] },
};
/** The last year with moving festivals filled in */
export const filledUntil = Math.max(...Object.keys(moving).map(Number));

/** Easter Sunday in the Gregorian calendar (the "anonymous" method) */
function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return `${y}-${String(Math.floor(n / 31)).padStart(2, "0")}-${String((n % 31) + 1).padStart(2, "0")}`;
}
/** Fourth Thursday of November */
const thanksgiving = (y: number) => shift(`${y}-11-22`, (4 - new Date(`${y}-11-22T00:00:00Z`).getUTCDay() + 7) % 7);

/** Every festival of a year with its days, with the changes people made in /office */
export function showings(year: number, state: State = empty): Showing[] {
  const list: Showing[] = [];
  const add = (key: FestivalKey, day: string, last = day, before = 2, name = "", moves = false) => {
    const id = `${key}-${year}${name && `-${name.split(" ")[0].toLowerCase()}${name.includes("Adha") ? "-adha" : ""}`}`;
    const own = state.dates[id];
    // A changed date moves the festival itself too
    if (own) [day, last] = [day === last ? own.to : day < own.from || day > own.to ? own.from : day, own.to];
    list.push({ id, key, name: name || nameOf(key), day, last, from: own?.from ?? shift(day, -before), to: last, moves, changed: !!own });
  };
  add("newyear", `${year}-01-01`, `${year}-01-02`);
  add("valentine", `${year}-02-14`);
  add("women", `${year}-03-08`);
  add("easter", easter(year));
  add("earth", `${year}-04-22`);
  add("anniversary", `${year}-06-20`);
  add("halloween", `${year}-10-31`);
  add("thanks", thanksgiving(year));
  add("christmas", `${year}-12-25`, `${year}-12-26`, 5);
  for (const [key, days] of Object.entries(moving[year] ?? {}) as [FestivalKey, string[]][]) for (const text of days) {
    const [, name, first, last] = /^(.*?) ?(\d\d-\d\d)(?: (\d\d-\d\d))?$/.exec(text)!;
    add(key, `${year}-${first}`, `${year}-${last ?? first}`, key === "dashain" || key === "tihar" || key === "kukur" ? 0 : 2, name, true);
  }
  return list.sort((a, b) => (a.from < b.from ? -1 : 1));
}
const around = (today: string, state: State) => { const y = Number(today.slice(0, 4)); return [...showings(y, state), ...showings(y + 1, state)]; };

export type Now = { key: FestivalKey; name: string; to: string; manual: boolean } | null;
/**
 * One turned on by hand wins, the newest first. After that a festival on its own day wins from one that is still coming,
 * and Nepal's own festivals win from the others. Kukur Tihar wins from Tihar on its day, because it starts later or is shorter. Of two that are still coming, the nearest one shows.
 */
export function festivalOn(today: string, state: State): Now {
  const manual = festivals.flatMap((f) => { const m = state.modes[f.key]; return m?.mode === "on" && (!m.until || m.until >= today) ? [{ key: f.key, name: f.name as string, to: m.until, manual: true, at: m.at }] : []; }).sort((a, b) => b.at - a.at)[0];
  if (manual) return { key: manual.key, name: manual.name, to: manual.to, manual: true };
  const itsDay = (s: Showing) => Number(s.day <= today && today <= s.last);
  const found = around(today, state).filter((s) => state.modes[s.key]?.mode !== "off" && s.from <= today && today <= s.to).sort((a, b) => itsDay(b) - itsDay(a) || (itsDay(a) ? Number(b.moves) - Number(a.moves) || (a.day === b.day ? (a.last <= b.last ? -1 : 1) : a.day < b.day ? 1 : -1) : a.day < b.day ? -1 : 1))[0];
  return found ? { key: found.key, name: found.name, to: found.to, manual: false } : null;
}
/** The next one visitors will see, and from when */
export function nextOn(today: string, state: State) {
  const now = festivalOn(today, state);
  for (let i = 1; i <= 400; i++) {
    const day = shift(today, i), then = festivalOn(day, state);
    if (then && (then.key !== now?.key || then.name !== now.name)) return { name: then.name, from: day };
  }
  return null;
}
/** What comes in the next year and a bit, without what is over */
export const coming = (today: string, state: State) => around(today, state).filter((s) => s.to >= today);
/** Dates someone should compare with the patro: from 30 days before */
export const toCheck = (today: string, state: State) => coming(today, state).filter((s) => s.moves && !state.checked.includes(s.id) && state.modes[s.key]?.mode !== "off" && s.from <= shift(today, 30));
/** The filled-in years end within twelve months */
export const runningOut = (today: string) => shift(today, 365) > `${filledUntil}-12-31`;

/** The number on the new year drawings and on the cake. In the second half of a year it is already the next one. */
export function yearFor(key: FestivalKey, today: string, started: number) {
  const year = Number(today.slice(0, 4)) + (Number(today.slice(5, 7)) >= 7 ? 1 : 0);
  return key === "newyear" ? String(year) : key === "baisakh" ? String(year + 57) : key === "anniversary" && year > started ? String(year - started) : "";
}

/** The same, or the year someone wrote in /office. That one counts until the automatic year moves on. */
export function yearShown(key: FestivalKey, today: string, state: State) {
  const auto = yearFor(key, today, state.started), own = isYearKey(key) ? state.years?.[key] : undefined;
  return own && own.of === auto ? own.value : auto;
}

const wishes: Partial<Record<FestivalKey, string>> = { christmas: "Merry Christmas", eid: "Eid Mubarak", women: "Happy Women's Day", anniversary: "Happy Anniversary, Griffity" };
/** Stands on the homepage in place of "Scroll to explore". The name says which Lhosar it is, the year is for the two new years. */
export const wishFor = (key: FestivalKey, name: string = nameOf(key), year = "") => (key === "newyear" || key === "baisakh" ? `Happy New Year ${year}` : (wishes[key] ?? `Happy ${name}`));
