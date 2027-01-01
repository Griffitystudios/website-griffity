import Festivals from "@/components/office/festivals";
import { levelOf, requireUser } from "@/lib/admin/auth";
import { coming, festivals, filledUntil, nextOn, runningOut, toCheck, yearFor, yearShown } from "@/lib/festivals/dates";
import { festivalNow, iconOf } from "@/lib/festivals/show";
import { today } from "@/lib/office/references";
import { getSetting } from "@/lib/office/settings";

export const metadata = { title: "Festivals" };

export default async function FestivalsPage() {
  const user = await requireUser("pages");
  const state = getSetting("festivals"), day = today(), next = coming(day, state), now = festivalNow();
  // The one that is on comes first, then the nearest
  const when = (key: string) => (now?.key === key ? "" : (next.find((s) => s.key === key)?.from ?? "9"));
  return (
    <Festivals
      now={now} soon={nextOn(day, state)} today={day} started={state.started} years={(["newyear", "baisakh"] as const).map((key) => ({ key, name: key === "newyear" ? "New Year" : "Nepali New Year", auto: yearFor(key, day, state.started), shown: yearShown(key, day, state) }))} change={levelOf(user, "pages") >= 2} check={toCheck(day, state)} ends={runningOut(day) ? filledUntil : null}
      list={[...festivals].sort((a, b) => (when(a.key) < when(b.key) ? -1 : 1)).map((f) => {
        const m = state.modes[f.key];
        // Turned on until a day that is over: automatic again
        const mode = m && !(m.mode === "on" && m.until && m.until < day) ? m.mode : "auto";
        return { key: f.key, name: f.name, mode, until: mode === "on" ? m!.until : "", icon: iconOf(f.key), next: next.filter((s) => s.key === f.key) };
      })}
    />
  );
}
