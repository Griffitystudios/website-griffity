/** The website is closed for visitors. `until` is Nepal time, "2026-12-31T07:00", or empty. */
export type Maintenance = { on: boolean; until: string; /** Opens again by itself at `until` */ auto: boolean; at: number; by: string };
export const open: Maintenance = { on: false, until: "", auto: false, at: 0, by: "" };

export const untilTime = (until: string) => Date.parse(`${until}:00+05:45`);
/** Also false when the time came and it opens by itself */
export const isClosed = (m: Maintenance, now = Date.now()) => m.on && !(m.auto && m.until && now >= untilTime(m.until));

const zone = "Asia/Kathmandu";
const dayOf = (time: number) => new Date(time).toLocaleDateString("en-CA", { timeZone: zone });
/** "at 7:00 AM", "tomorrow at 7:00 AM" or "on Friday 1 January at 7:00 AM". Empty when there is no time, or it is over. */
export function opensAt(until: string, now = Date.now()) {
  const time = until ? untilTime(until) : NaN;
  if (!(time > now)) return "";
  const clock = new Date(time).toLocaleTimeString("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" });
  const day = dayOf(time);
  if (day === dayOf(now)) return `at ${clock}`;
  if (day === dayOf(now + 86_400_000)) return `tomorrow at ${clock}`;
  return `on ${new Date(time).toLocaleDateString("en-GB", { timeZone: zone, weekday: "long", day: "numeric", month: "long" }).replace(",", "")} at ${clock}`;
}

/** These stay open while the website is closed: the office, the client portal, and every link on a paper or in an email. */
const staysOpen = /^\/(office|admin|portal|check|a|A|share|door|iclock|api|media|images|video|logos|covers|_next|robots\.txt|favicon\.ico)(\/|$)/;
export const isWebsitePage = (path: string) => !staysOpen.test(path);
