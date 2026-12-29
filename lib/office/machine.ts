import "server-only";
import { Problem } from "@/lib/cms/clean";
import { log } from "@/lib/cms/db";
import { all, one, run, together } from "./db";
import { network } from "./door";
import { notify } from "./notices";
import { getSetting } from "./settings";
import { getMembers, now } from "./team";

// Fingerprint and face machines (ZKTeco and others with "ADMS" or "Cloud Server") send their list here by themselves.
// A new machine does nothing until HR approves it. Afterwards it only counts from the network it was approved on.

type Machine = { serial: string; name: string; state: string; seen_at: number; address: string };
export const goodSerial = (value: string | null) => (value && /^[A-Za-z0-9_-]{4,40}$/.test(value) ? value : null);

/** Remembers the machine, and says whether its list counts */
export function meet(serial: string, ip: string): boolean {
  const from = network(ip);
  const known = one<Machine>("SELECT * FROM machines WHERE serial = ?", serial);
  if (!known) {
    // Strangers on the internet can knock too, so only a few new ones are remembered
    if (one<{ n: number }>("SELECT COUNT(*) AS n FROM machines WHERE state = 'waiting'")!.n >= 10) run("DELETE FROM machines WHERE serial = (SELECT serial FROM machines WHERE state = 'waiting' ORDER BY seen_at LIMIT 1)");
    run("INSERT INTO machines (serial, seen_at, address) VALUES (?, ?, ?)", serial, Date.now(), from);
    return false;
  }
  if (known.state !== "approved") { run("UPDATE machines SET seen_at = ?, address = ? WHERE serial = ?", Date.now(), from, serial); return false; }
  if (known.address !== from && !getSetting("door").networks.some((n) => n.address === from)) {
    // The same number from another place: the office internet changed, or someone pretends to be the machine
    if (run("UPDATE machines SET state = 'moved' WHERE serial = ?", serial).changes) notify(getMembers().filter((m) => m.active && m.level >= 3).map((m) => m.id), null, "The attendance machine sends from another internet address. Check it in Work rules.", "/office/rules");
    return false;
  }
  run("UPDATE machines SET seen_at = ? WHERE serial = ?", Date.now(), serial);
  return true;
}

/** One line for each finger: number of the person, day and time */
export function readPunches(serial: string, body: string) {
  const today = now().day;
  const oldest = new Date(Date.now() - 60 * 86_400_000).toISOString().slice(0, 10);
  const lines = body.split(/\r?\n/).slice(0, 5000).map((l) => /^\s*(\S{1,24})\t(\d{4}-\d\d-\d\d) ([01]\d|2[0-3]):([0-5]\d)/.exec(l)).filter((m) => m !== null);
  const touched = new Set<string>();
  together(() => {
    for (const [, pin, day, h, m] of lines) if (day <= today && day >= oldest && run("INSERT OR IGNORE INTO punches (serial, pin, day, time) VALUES (?, ?, ?, ?)", serial, pin, day, `${h}:${m}`).changes) touched.add(`${pin} ${day}`);
    for (const x of touched) { const [pin, day] = x.split(" "); count(pin, day); }
  });
  return lines.length;
}
/** First finger of the day is coming, the last one is leaving. Days that HR corrected stay as they are. */
function count(pin: string, day: string) {
  const user = one<{ user_id: number }>("SELECT user_id FROM machine_people WHERE pin = ?", pin)?.user_id;
  if (!user) return;
  const { came, last } = one<{ came: string; last: string }>("SELECT MIN(time) AS came, MAX(time) AS last FROM punches WHERE pin = ? AND day = ?", pin, day)!;
  const went = last > came ? last : null;
  const row = one<{ came: string; went: string | null; changed: string | null; how: string }>("SELECT came, went, changed, how FROM attendance WHERE user_id = ? AND day = ?", user, day);
  if (row?.changed) return;
  if (!row) run("INSERT INTO attendance (user_id, day, came, went, place, how) VALUES (?, ?, ?, ?, 'office', 'machine')", user, day, came, went);
  else if (row.how === "machine") run("UPDATE attendance SET came = ?, went = ? WHERE user_id = ? AND day = ?", came, went, user, day);
  else run("UPDATE attendance SET came = MIN(came, ?), went = CASE WHEN ? > came AND ? > COALESCE(went, '') THEN ? ELSE went END WHERE user_id = ? AND day = ?", came, last, last, last, user, day);
}

export type MachineView = { machines: { serial: string; name: string; state: string; seenAt: number }[]; people: { id: number; name: string; pin: string }[]; unknown: string[] };
export function machineView(): MachineView {
  const pins = new Map(all<{ pin: string; user_id: number }>("SELECT pin, user_id FROM machine_people").map((p) => [p.user_id, p.pin]));
  return {
    machines: all<Machine>("SELECT * FROM machines ORDER BY state = 'approved' DESC, seen_at DESC").map((m) => ({ serial: m.serial, name: m.name, state: m.state, seenAt: m.seen_at })),
    people: getMembers().filter((m) => m.active && m.checksIn && m.level > 0).map((m) => ({ id: m.id, name: m.name, pin: pins.get(m.id) ?? "" })),
    unknown: all<{ pin: string }>("SELECT DISTINCT pin FROM punches WHERE pin NOT IN (SELECT pin FROM machine_people) ORDER BY pin LIMIT 30").map((p) => p.pin),
  };
}
export function answerMachine(serial: string, yes: boolean, by: string) {
  if (!one("SELECT 1 FROM machines WHERE serial = ?", serial)) throw new Problem("This machine was not found.");
  if (yes) run("UPDATE machines SET state = 'approved' WHERE serial = ?", serial);
  else run("DELETE FROM machines WHERE serial = ?", serial);
  log(by, `${yes ? "Approved" : "Removed"} the attendance machine ${serial}`);
}
/** Which number each person has on the machine */
export function savePins(input: Record<number, string>, by: string) {
  const members = getMembers();
  const rows = Object.entries(input).map(([id, pin]) => [Number(id), String(pin).trim()] as const).filter(([, pin]) => pin);
  if (rows.some(([id, pin]) => !members.some((m) => m.id === id) || !/^[A-Za-z0-9]{1,24}$/.test(pin))) throw new Problem("The number on the machine is only digits, like 12.");
  if (new Set(rows.map(([, pin]) => pin)).size !== rows.length) throw new Problem("Two people have the same number.");
  together(() => {
    run("DELETE FROM machine_people");
    for (const [id, pin] of rows) run("INSERT INTO machine_people (pin, user_id) VALUES (?, ?)", pin, id);
    for (const { pin, day } of all<{ pin: string; day: string }>("SELECT DISTINCT pin, day FROM punches WHERE day >= ?", `${now().day.slice(0, 7)}-01`)) count(pin, day);
  });
  log(by, "Changed the numbers on the attendance machine");
}
