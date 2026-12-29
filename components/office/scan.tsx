"use client";

import { startAuthentication, startRegistration, type AuthenticationResponseJSON, type PublicKeyCredentialRequestOptionsJSON } from "@simplewebauthn/browser";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { askPhone, sendPhone, sendScan } from "@/app/office/actions";
import { box, call, gold, Message, pageTitle, plain } from "@/components/admin/ui";
import type { MyPhone, Step } from "@/lib/office/door";
import { clock } from "./form";

export const steps: Record<Step, string> = { in: "Check in", out: "Check out", back: "I am back at work" };
const done: Record<Step, string> = { in: "You are checked in", out: "You are checked out", back: "Welcome back" };

/** Asks the phone for the finger or face. Returns words for the person when it does not work. */
export async function sign(options: PublicKeyCredentialRequestOptionsJSON): Promise<AuthenticationResponseJSON | string> {
  try {
    return await startAuthentication({ optionsJSON: options });
  } catch (error) {
    return error instanceof Error && error.name === "NotAllowedError" ? "Your finger or face was not checked. Please try again." : "This phone cannot check your finger or face. Turn on a screen lock with fingerprint or face, then try again.";
  }
}

export function Scan({ ticket, options, step, name }: { ticket: string; options: PublicKeyCredentialRequestOptionsJSON; step: Step; name: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [time, setTime] = useState("");
  const go = async () => {
    setBusy(true); setError("");
    const answer = await sign(options);
    if (typeof answer === "string") { setBusy(false); return setError(answer); }
    const r = await call(() => sendScan(ticket, answer, step));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setTime(r.value);
  };
  if (time) return <div className="text-center"><p className="text-[64px] leading-none text-label" aria-hidden>✓</p><h1 className="mt-4 text-[26px] font-semibold">{done[step]}</h1><p className="mt-1 text-soft">{name}, {clock(time)}</p><Link href="/office" className={`${plain} mt-8 inline-block`}>Open the office</Link></div>;
  return <div className="text-center"><h1 className="text-[26px] font-semibold">Hi {name.split(" ")[0]}</h1><p className="mb-7 mt-1 text-soft">Your phone will ask for your finger or face.</p>{error && <div className="mb-5"><Message bad text={error} /></div>}<button type="button" autoFocus disabled={busy} onClick={go} className={`${gold} w-full py-4 text-[18px]`}>{busy ? "One moment…" : steps[step]}</button></div>;
}

export function PhoneCard({ phone }: { phone: MyPhone }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const register = async () => {
    setBusy(true); setError("");
    const asked = await call(askPhone);
    if (!asked.ok) { setBusy(false); return setError(asked.error); }
    try {
      const answer = await startRegistration({ optionsJSON: asked.value.options });
      const r = await call(() => sendPhone(asked.value.ticket, answer));
      if (!r.ok) setError(r.error);
      else router.refresh();
    } catch (e) {
      setError(e instanceof Error && e.name === "NotAllowedError" ? "Your finger or face was not checked. Please try again." : e instanceof Error && e.name === "InvalidStateError" ? "This phone is registered already." : "This phone cannot do it. Turn on a screen lock with fingerprint or face, then try again.");
    }
    setBusy(false);
  };
  return (
    <div className="mx-auto max-w-[560px]">
      <h1 className={pageTitle}>My phone</h1>
      <p className="mb-6 mt-1.5 text-soft">You check in and out with your own phone and your finger or face. Your finger or face never leaves the phone.</p>
      <section className={`${box} p-5 md:p-7`}>
        {phone.state === "approved" && <><h2 className="text-[18px] font-semibold">{phone.name}</h2><p className="mt-1 text-soft">{phone.here ? "This phone is ready. Scan the code at the door to check in." : "Approved. Use that phone to check in, in the same browser."}</p></>}
        {phone.state === "waiting" && <><h2 className="text-[18px] font-semibold">Waiting for HR</h2>{phone.digits ? <><p className="mt-1 text-soft">Go to HR with this phone and show these numbers.</p><p className="mt-4 text-[48px] font-light leading-none tracking-[0.2em] text-label">{phone.digits}</p></> : <p className="mt-1 text-soft">Open this page on the phone you registered to see your numbers for HR.</p>}</>}
        {phone.state === "none" && <><h2 className="text-[18px] font-semibold">No phone yet</h2><p className="mt-1 text-soft">Open this page on your own phone, in the browser it uses for links, and press the button.</p></>}
        {error && <div className="mt-4"><Message bad text={error} /></div>}
        {!(phone.state === "approved" && phone.here) && !phone.digits && <button type="button" disabled={busy} onClick={() => (phone.state !== "approved" || confirm("Register this phone in place of the old one? HR has to approve it again.")) && register()} className={`${phone.state === "none" ? gold : plain} mt-5`}>{busy ? "One moment…" : "Register this phone"}</button>}
      </section>
    </div>
  );
}
