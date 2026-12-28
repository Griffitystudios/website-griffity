"use client";

import { comeIn, goOut, stillHere } from "@/app/office/actions";
import { box, gold, Message, plain } from "@/components/admin/ui";
import { clock, day, useSend } from "./form";

export default function CheckIn({ today, row }: { today: string; row: { came: string; went: string | null; place: string } | null }) {
  const { busy, error, send } = useSend();
  return (
    <section className={`${box} flex flex-wrap items-center justify-between gap-x-8 gap-y-4 p-5 md:px-7 md:py-6`} aria-label="Today">
      <div>
        <p className="text-[14px] text-soft">{day(today)}</p>
        <p className="mt-0.5 text-[19px] font-semibold">{!row ? "You are not checked in" : row.went ? `${clock(row.came)} to ${clock(row.went)}` : `Checked in at ${clock(row.came)}`}{row && <span className="font-normal text-soft">, {row.place === "home" ? "from home" : "at the office"}</span>}</p>
        {error && <Message bad text={error} />}
      </div>
      <div className="flex flex-wrap gap-2.5">
        {!row && <><button type="button" disabled={busy} onClick={() => send(() => comeIn("office"))} className={gold}>Check in at the office</button><button type="button" disabled={busy} onClick={() => send(() => comeIn("home"))} className={plain}>From home</button></>}
        {row && !row.went && <button type="button" disabled={busy} onClick={() => confirm("Check out for today?") && send(goOut)} className={gold}>Check out</button>}
        {row?.went && <button type="button" disabled={busy} onClick={() => send(stillHere)} className={plain}>I am still working</button>}
      </div>
    </section>
  );
}
