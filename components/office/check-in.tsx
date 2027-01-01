"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { beginHome, comeIn, goOut, homeFinished, sendScan, stillHere } from "@/app/office/actions";
import FestivalIcon from "@/components/festivals/icon";
import { box, call, Dialog, gold, input, Message, plain } from "@/components/admin/ui";
import type { Icon } from "@/lib/festivals/show";
import type { Pieces } from "@/lib/amber/draw";
import FestivalScene from "@/components/festivals/scene";
import type { MyPhone, Step } from "@/lib/office/door";
import { clock, day, Label, useSend } from "./form";
import { sign, steps } from "./scan";

export type Door = { phone: MyPhone; home: boolean; finished: string[] };
type Row = { came: string; went: string | null; place: string } | null;

export default function CheckIn({ today, row, door, festival, amber }: { today: string; row: Row; door: Door | null; festival?: Icon | null; amber?: Pieces | null }) {
  const { busy, error, send } = useSend();
  return (
    <section className={`${box} relative flex flex-wrap items-center justify-between gap-x-8 gap-y-4 p-5 md:px-7 md:py-6 ${festival ? (amber ? "mt-[184px] md:mt-[208px]" : "mt-[110px] md:mt-[136px]") : ""}`} aria-label="Today">
      {festival && (amber ? <FestivalScene icon={festival} amber={amber} className="!absolute bottom-full left-0 w-[260px] md:left-1 md:w-[300px]" /> : <FestivalIcon icon={festival} className="absolute bottom-full left-0 w-[230px] md:left-1 md:w-[300px]" />)}
      <div className="max-w-[560px]">
        <p className="text-[14px] text-soft">{day(today)}</p>
        <p className="mt-0.5 text-[19px] font-semibold">{!row ? "You are not checked in" : row.went ? `${clock(row.came)} to ${clock(row.went)}` : `Checked in at ${clock(row.came)}`}{row && <span className="font-normal text-soft">, {row.place === "home" ? "from home" : "at the office"}</span>}</p>
        {door && <p className="mt-1 text-[14px] text-soft">{door.phone.state === "none" ? "Register your phone first, then you can check in with it." : door.phone.state === "waiting" ? "HR has to approve your phone." : row?.place === "home" ? "" : row ? (row.went ? "Scan the code at the door again if you come back." : "Scan the code at the door when you leave.") : "Scan the code at the door with your phone."}</p>}
        {error && <Message bad text={error} />}
      </div>
      <div className="flex flex-wrap gap-2.5">
        {door ? (
          door.phone.state !== "approved" ? <Link href="/office/phone" className={gold}>My phone</Link> : row ? row.place === "home" && <Home key={row.went ? "back" : "out"} step={row.went ? "back" : "out"} finished={door.finished} /> : door.home && <Home key="in" step="in" finished={[]} />
        ) : (
          <>
            {!row && <><button type="button" disabled={busy} onClick={() => send(() => comeIn("office"))} className={gold}>Check in at the office</button><button type="button" disabled={busy} onClick={() => send(() => comeIn("home"))} className={plain}>From home</button></>}
            {row && !row.went && <button type="button" disabled={busy} onClick={() => confirm("Check out for today?") && send(goOut)} className={gold}>Check out</button>}
            {row?.went && <button type="button" disabled={busy} onClick={() => send(stillHere)} className={plain}>I am still working</button>}
          </>
        )}
      </div>
    </section>
  );
}

/** From home. On a computer it shows a code for the phone; on the phone it asks for the finger or face straight away. */
function Home({ step, finished }: { step: Step; finished: string[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(finished.map((t) => `- ${t}`).join("\n"));
  const [code, setCode] = useState<{ ticket: string; picture: string } | null>(null);
  const [old, setOld] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const close = () => { setOpen(false); setCode(null); setError(""); };
  const go = async () => {
    setBusy(true); setError(""); setOld(false);
    const r = await call(() => beginHome(step === "out" ? note : ""));
    if (!r.ok) { setBusy(false); setOpen(true); return setError(r.error); }
    if (!r.value.options) { setBusy(false); setOpen(true); return setCode({ ticket: r.value.ticket, picture: r.value.picture }); }
    const answer = await sign(r.value.options);
    const sent = typeof answer === "string" ? { ok: false as const, error: answer } : await call(() => sendScan(r.value.ticket, answer, step));
    setBusy(false);
    if (!sent.ok) { setOpen(true); return setError(sent.error); }
    close();
    router.refresh();
  };
  useEffect(() => {
    if (!code) return;
    const end = Date.now() + 178_000;
    const timer = setInterval(async () => {
      if (Date.now() > end) { clearInterval(timer); setCode(null); setOld(true); return; }
      const r = await call(() => homeFinished(code.ticket));
      if (r.ok && r.value) { clearInterval(timer); setOpen(false); setCode(null); router.refresh(); }
    }, 2000);
    return () => clearInterval(timer);
  }, [code, router]);
  return (
    <>
      <button type="button" disabled={busy} onClick={() => (step === "out" ? setOpen(true) : go())} className={gold}>{busy && !open ? "One moment…" : step === "in" ? "Check in from home" : steps[step]}</button>
      {open && (
        <Dialog title={step === "in" ? "Check in from home" : steps[step]} onClose={close}>
          {code ? <div className="text-center"><p className="mb-4">Scan this with your registered phone.</p><img src={code.picture} alt="Code for your phone" className="mx-auto w-[240px] rounded-[16px] bg-white p-3" /><p className="mt-4 text-[14px] text-soft">It works for 3 minutes, only for you.</p></div> : (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); go(); }}>
              {step === "out" && <Label text="What did you do today?" help={finished.length ? "Your finished tasks are filled in already." : undefined}><textarea required minLength={5} maxLength={1000} rows={6} value={note} onChange={(e) => setNote(e.target.value)} className={input} /></Label>}
              {old && <p className="text-soft">The code got too old.</p>}
              {error && <Message bad text={error} />}
              <button disabled={busy} className={gold}>{busy ? "One moment…" : old || error ? "Try again" : steps[step]}</button>
            </form>
          )}
        </Dialog>
      )}
    </>
  );
}
