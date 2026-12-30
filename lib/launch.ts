/** Midnight in Nepal, 1 January 2027, and the end of that day */
export const OPENS = Date.parse("2027-01-01T00:00:00+05:45");
export const ENDS = Date.parse("2027-01-02T00:00:00+05:45");

export type Phase = "before" | "day" | "after";
export const phaseAt = (now: number): Phase => (now < OPENS ? "before" : now < ENDS ? "day" : "after");

/** The time now. Away from the real website, ?time=2026-12-31T23:59:45 shows another moment, to look at it before it happens. */
export function timeNow(real: boolean, time?: string | string[]) {
  const asked = !real && typeof time === "string" ? Date.parse(/[+Z]/.test(time.slice(10)) ? time : `${time}+05:45`) : NaN;
  return Number.isNaN(asked) ? Date.now() : asked;
}
