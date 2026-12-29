import "server-only";
import { cache } from "react";
import { log } from "@/lib/cms/db";
import { Problem } from "@/lib/cms/clean";
import { today } from "@/lib/office/references";
import { getSetting, saveFestivals } from "@/lib/office/settings";
import files from "./drawings.json";
import { festivalOn, isFestival, nameOf, shift, showings, toCheck, yearFor, type FestivalKey, type Mode } from "./dates";

// The drawings come from the Figma page "Festival effects". They stay on the server, so visitors only download the one that is on.

type Move = [turn: number, size: number, x: number, y: number];
export type Part = { svg: string; pivot?: [number, number] | "c" | "b" | "t"; touch?: Move; peak?: Move };
type File = {
  /** Colours that differ: [dark mode, light mode], used as --f0, --f1… */
  vars: string[][];
  parts: (Partial<Part> & { digits?: string })[];
  bits: string[];
  /** Which drawing, x %, y %, size, turn, strength */
  sky: number[][];
  motion: string;
  fixed: { x?: number; y?: number; wide?: number; hang?: number; spark?: number; svg: string }[];
  burst: string[];
  /** Which drawing, then x, y and turn at the top, then x, y and turn while falling away */
  fly: number[][];
};
const drawings = files as unknown as { digits: Record<"latin" | "nepali", [string, number][]>; festivals: Record<FestivalKey, File> };

export type Icon = { name: string; colours: Record<string, string>; parts: Part[]; burst: string[]; fly: number[][]; calm: boolean };
export type Festival = { key: FestivalKey; icon: Icon; /** The same drawing once more, for the end of the page */ end: Icon; bits: string[]; sky: number[][]; motion: string; fixed: File["fixed"] };

/** Gradients need their own names when two drawings are on one page */
const own = (svg: string, name: string) => svg.replace(/(id="|url\(#|href="#)/g, `$1${name}-`);

/** Numbers of the year: each one hops by itself */
function numbers(key: FestivalKey, year: string, fill: string): Part[] {
  const nepali = key === "baisakh", size = nepali ? 0.754 : 0.806, base = nepali ? 186 : 187.4;
  const glyphs = [...year].map((n) => drawings.digits[nepali ? "nepali" : "latin"][Number(n)]);
  let x = 150 - (glyphs.reduce((w, g) => w + g[1], 0) * size) / 2;
  return glyphs.map(([d, width], i) => {
    const svg = `<path transform="translate(${x.toFixed(1)} ${base}) scale(${size})" d="${d}" fill="${fill}"/>`;
    x += width * size;
    return nepali ? { svg, pivot: "c", touch: [0, 0.95, 0, 0], peak: [0, 1.12, 0, 0] } : { svg, pivot: "b", touch: [0, 0.92, 0, 0], peak: ([[-6, 1, 0, -10], [4, 1, 0, -26], [-4, 1, 0, -14], [7, 1, 0, -22]] as Move[])[i % 4] };
  });
}

export function iconOf(key: FestivalKey, place = "i"): Icon {
  const file = drawings.festivals[key], name = `${place}-${key}`;
  const parts = file.parts.flatMap((p): Part[] => (p.digits ? numbers(key, yearFor(key, today()), p.digits) : [{ ...(p as Part), svg: `<g transform="translate(33 73) scale(1.3)">${own(p.svg!, name)}</g>` }]));
  return { name: nameOf(key), colours: Object.fromEntries(file.vars.flatMap(([dark, light], i) => [[`--d${i}`, dark], [`--l${i}`, light]])), parts, burst: file.burst, fly: file.fly, calm: key === "buddha" };
}
export function festivalOf(key: FestivalKey): Festival {
  const { bits, sky, motion, fixed } = drawings.festivals[key];
  return { key, icon: iconOf(key, "h"), end: iconOf(key, "e"), bits: bits.map((b, i) => own(b, `b${i}`)), sky, motion, fixed: fixed.map((f, i) => ({ ...f, svg: own(f.svg, `f${i}`) })) };
}

/** The festival of today. A problem here must never stop the homepage. */
export const festivalNow = cache(() => {
  try {
    return festivalOn(today(), getSetting("festivals"));
  } catch (error) {
    console.error("Festival could not be read:", error);
    return null;
  }
});

/** How many dates wait for someone to compare them with the patro */
export const festivalsToCheck = () => toCheck(today(), getSetting("festivals")).length;

// ----- Changes from /office -----

const real = (day: unknown, label: string) => {
  if (typeof day !== "string" || !/^20\d\d-\d\d-\d\d$/.test(day) || Number.isNaN(Date.parse(day)) || shift(day, 0) !== day) throw new Problem(`Choose “${label}”.`);
  return day;
};
export function setMode(key: unknown, mode: Mode, until: unknown, by: string) {
  if (!isFestival(key) || !["auto", "on", "off"].includes(mode)) throw new Problem("This festival does not exist.");
  const end = mode === "on" && until ? real(until, "Show until") : "";
  if (end && end < today()) throw new Problem("“Show until” is in the past.");
  const state = getSetting("festivals");
  const modes = { ...state.modes };
  if (mode === "auto") delete modes[key];
  else modes[key] = { mode, until: end, at: Date.now() };
  saveFestivals({ ...state, modes }, by);
  log(by, `Festival ${nameOf(key)}: ${mode === "auto" ? "automatic" : mode === "off" ? "off" : `on${end ? ` until ${end}` : ""}`}`);
}
const find = (id: unknown) => {
  const found = typeof id === "string" ? showings(Number(/-(\d{4})/.exec(id)?.[1]), getSetting("festivals")).find((s) => s.id === id) : undefined;
  if (!found) throw new Problem("This festival date does not exist.");
  return found;
};
/** Without days, goes back to the filled-in ones */
export function setDates(id: unknown, days: { from: string; to: string } | null, by: string) {
  const s = find(id), state = getSetting("festivals"), dates = { ...state.dates };
  delete dates[s.id];
  if (days) {
    const from = real(days.from, "First day"), to = real(days.to, "Last day");
    if (to < from) throw new Problem("The last day is before the first day.");
    if (shift(from, 45) < to) throw new Problem("A festival can show for 45 days at most.");
    if (Math.abs(Date.parse(from) - Date.parse(s.day)) > 60 * 86_400_000) throw new Problem(`These days are too far from ${s.name} ${s.day.slice(0, 4)}.`);
    dates[s.id] = { from, to };
  }
  saveFestivals({ ...state, dates, checked: days ? [...new Set([...state.checked, s.id])] : state.checked.filter((c) => c !== s.id) }, by);
  log(by, `Festival ${s.name} ${s.day.slice(0, 4)}: ${days ? `shows ${days.from} to ${days.to}` : "back to the filled-in dates"}`);
}
export function confirmDate(id: unknown, by: string) {
  const s = find(id), state = getSetting("festivals");
  if (state.checked.includes(s.id)) return;
  saveFestivals({ ...state, checked: [...state.checked, s.id] }, by);
  log(by, `Festival ${s.name} ${s.day.slice(0, 4)}: date checked`);
}
