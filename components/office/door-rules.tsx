"use client";

import { useState } from "react";
import { answerClock, changeDoor, makeDoorLink, setPins } from "@/app/office/actions";
import { ago, box, call, gold, input, Message, plain } from "@/components/admin/ui";
import type { DoorView } from "@/lib/office/door";
import type { MachineView } from "@/lib/office/machine";
import Copy from "./copy";
import { Tick, useSend } from "./form";

const part = `${box} mb-5 p-5 md:p-7`;
export function DoorRules({ door }: { door: DoorView }) {
  const { busy, error, setError, send } = useSend();
  const [link, setLink] = useState("");
  const [name, setName] = useState("Office Wi-Fi");
  const pair = async () => { setError(""); const r = await call(makeDoorLink); if (r.ok) setLink(r.value); else setError(r.error); };
  const missing = door.people - door.phones;
  return (
    <section className={part}>
      <h2 className="text-[18px] font-semibold">Check in with the door code</h2>
      <p className="mb-5 mt-1 text-[14px] text-soft">People scan a code at the door with their own phone, and the phone checks their finger or face. Nobody can check in for a friend.</p>
      <ol className="space-y-5">
        <li><p className="font-medium">1. The screen at the door{door.screen && <span className="text-label"> ✓</span>}</p><p className="text-[14px] text-soft">Make a link and open it on the tablet at the door. The link works once, for one hour.</p>{link ? <div className="mt-2.5 flex flex-wrap items-center gap-2.5"><input readOnly aria-label="Link for the door screen" value={link} onFocus={(e) => e.target.select()} className={`${input} min-w-[200px] !w-auto flex-1 py-2 text-[13px]`} /><Copy text={link} /></div> : <button type="button" disabled={busy} onClick={() => (!door.screen || confirm("Set up another screen? The one at the door now stops working when the new one starts.")) && pair()} className={`${plain} mt-2.5`}>{door.screen ? "Set up another screen" : "Make a link"}</button>}</li>
        <li><p className="font-medium">2. Phones: {door.phones} of {door.people} ready{!missing && door.people > 0 && <span className="text-label"> ✓</span>}</p><p className="text-[14px] text-soft">Everyone opens “My phone” on their own phone and registers it. You approve it under Staff.</p></li>
        <li><p className="font-medium">3. Turn it on</p><p className="mb-2.5 text-[14px] text-soft">The buttons on the start page then stop working. If a phone is lost, HR can still correct a day.</p><Tick text="Check in with the door code" checked={door.on} onChange={(on) => { if (!busy && (!on || !missing || confirm(`${missing} ${missing === 1 ? "person has" : "people have"} no approved phone and cannot check in. Turn it on anyway?`))) send(() => changeDoor({ on, wifi: door.wifi })); }} /></li>
        <li><p className="font-medium">4. Only on the office Wi-Fi <span className="font-normal text-soft">(a good idea)</span></p><p className="text-[14px] text-soft">Without this, a friend at the door could send a photo of the code, quickly enough for someone at home to use it. Open this page on the office Wi-Fi and add it.</p>
          {door.networks.length > 0 && <ul className="mt-2.5 space-y-1 text-[14px]">{door.networks.map((n) => <li key={n.address}>{n.name} <span className="text-soft">{n.address}</span><button type="button" disabled={busy} onClick={() => confirm("Remove this Wi-Fi?") && send(() => changeDoor({ on: door.on, wifi: door.wifi && door.networks.length > 1, remove: n.address }))} className="ml-3 text-soft hover:text-red-500">Remove</button></li>)}</ul>}
          {!door.networks.some((n) => n.address === door.here) && <div className="mt-2.5 flex flex-wrap gap-2.5"><input value={name} maxLength={60} aria-label="Name of the Wi-Fi" onChange={(e) => setName(e.target.value)} className={`${input} !w-[200px] py-2 text-[14px]`} /><button type="button" disabled={busy} onClick={() => send(() => changeDoor({ on: door.on, wifi: door.wifi, addHere: name }))} className={plain}>Add the internet I use now</button></div>}
          <div className="mt-3"><Tick text="Phones must be on the office Wi-Fi" checked={door.wifi} onChange={(wifi) => { if (!busy) send(() => changeDoor({ on: door.on, wifi })); }} /></div>
        </li>
      </ol>
      {error && <div className="mt-4"><Message bad text={error} /></div>}
    </section>
  );
}

export function MachineRules({ view, server }: { view: MachineView; server: string }) {
  const [pins, setPin] = useState<Record<number, string>>(Object.fromEntries(view.people.map((p) => [p.id, p.pin])));
  const { busy, error, send } = useSend();
  return (
    <section className={part}>
      <h2 className="text-[18px] font-semibold">Fingerprint or face machine</h2>
      <p className="mb-4 mt-1 text-[14px] text-soft">For later. Buy one with “ADMS” or “Cloud Server”, and type this server in its menu: <b className="font-medium text-ink">{server}</b>. It then appears here.</p>
      {view.machines.length > 0 && <ul className="mb-5 divide-y divide-ink/10 border-y border-ink/10">{view.machines.map((m) => <li key={m.serial} className="flex flex-wrap items-center justify-between gap-3 py-3"><span>{m.serial}<span className={`block text-[13px] ${m.state === "approved" ? "text-soft" : "text-label"}`} suppressHydrationWarning>{m.state === "approved" ? "Working" : m.state === "moved" ? "Sends from another internet address. Approve again if this is right." : "New. Check the serial number on the machine."} · seen {ago(m.seenAt)}</span></span><span className="flex gap-2.5">{m.state !== "approved" && <button type="button" disabled={busy} onClick={() => send(() => answerClock(m.serial, true))} className={plain}>Approve</button>}<button type="button" disabled={busy} onClick={() => confirm("Remove this machine?") && send(() => answerClock(m.serial, false))} className={plain}>Remove</button></span></li>)}</ul>}
      {view.machines.some((m) => m.state === "approved") && (
        <form onSubmit={(e) => { e.preventDefault(); send(() => setPins(pins)); }}>
          <p className="font-medium">Number of each person on the machine</p>
          {view.unknown.length > 0 && <p className="text-[14px] text-label">Used on the machine, but nobody has it here: {view.unknown.join(", ")}</p>}
          <div className="my-3 grid gap-x-8 gap-y-2 sm:grid-cols-2">{view.people.map((p) => <label key={p.id} className="flex items-center justify-between gap-4 text-[14px]">{p.name}<input inputMode="numeric" value={pins[p.id] ?? ""} onChange={(e) => setPin({ ...pins, [p.id]: e.target.value })} className={`${input} !w-[96px] py-1.5`} /></label>)}</div>
          <button disabled={busy} className={gold}>Save numbers</button>
        </form>
      )}
      {error && <div className="mt-3"><Message bad text={error} /></div>}
    </section>
  );
}
