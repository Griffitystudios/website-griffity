"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { finishPhoneCode, startPhoneCode, stopPhoneCode } from "@/app/office/actions";
import { call, gold, input, Message, plain } from "@/components/admin/ui";
import Copy from "./copy";

/** Setting up the 6-digit code from a phone app, step by step. */
export default function PhoneCode({ on, spare, needed, onDone }: { on: boolean; spare: number; needed: boolean; /** Where to go after setting up, when this is its own page */ onDone?: string }) {
  const router = useRouter();
  const [step, setStep] = useState<"start" | "password" | "scan" | "codes" | "off">("start");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<{ secret: string; picture: string } | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async <T,>(work: () => Promise<{ ok: true; value: T } | { ok: false; error: string }>, then: (value: T) => void) => {
    setBusy(true);
    setError("");
    const r = await call(work);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    then(r.value);
  };
  const back = () => { setStep("start"); setPassword(""); setCode(""); setError(""); };
  const askPassword = (button: string, submit: () => void) => (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4">
      <label className="block text-[14px] font-medium"><span className="mb-1.5 block">Your password</span><input autoFocus required type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} /></label>
      {error && <Message bad text={error} />}
      <div className="flex gap-2.5"><button disabled={busy} className={gold}>{busy ? "Please wait…" : button}</button><button type="button" onClick={back} className={plain}>Back</button></div>
    </form>
  );

  if (step === "password") return askPassword("Next", () => run(() => startPhoneCode(password), (value) => { setSetup(value); setPassword(""); setStep("scan"); }));
  if (step === "off") return askPassword("Turn off", () => run(() => stopPhoneCode(password), () => { back(); router.refresh(); }));
  if (step === "scan" && setup)
    return (
      <form onSubmit={(e) => { e.preventDefault(); run(() => finishPhoneCode(code), (value) => { setCodes(value); setCode(""); setStep("codes"); }); }} className="space-y-4">
        <p>1. Install <b className="font-medium">Google Authenticator</b> on your phone.<br />2. In the app, press + and scan this picture.<br />3. Type the 6 numbers that the app shows.</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={setup.picture} alt="QR code to scan with your phone" width={190} height={190} className="rounded-[10px] bg-white" />
        <details className="text-[13px] text-soft"><summary className="cursor-pointer">I cannot scan it</summary><p className="mt-2">Type this key in the app instead: <span className="select-all font-mono text-ink [overflow-wrap:anywhere]">{setup.secret.match(/.{1,4}/g)!.join(" ")}</span></p></details>
        <label className="block text-[14px] font-medium"><span className="mb-1.5 block">6 numbers from the app</span><input required inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} className={`${input} max-w-[190px] text-[20px] tracking-[0.15em]`} /></label>
        {error && <Message bad text={error} />}
        <div className="flex gap-2.5"><button disabled={busy} className={gold}>{busy ? "Checking…" : "Turn on"}</button><button type="button" onClick={back} className={plain}>Back</button></div>
      </form>
    );
  if (step === "codes")
    return (
      <div className="space-y-4">
        <p><b className="font-medium">Your phone code is on.</b> Keep these spare codes somewhere safe, not on your phone. If you lose your phone, each one lets you in once. You will not see them again.</p>
        <ul className="grid grid-cols-2 gap-2 rounded-[10px] border border-ink/15 p-4 font-mono text-[15px]">{codes.map((c) => <li key={c} className="select-all">{c}</li>)}</ul>
        <div className="flex gap-2.5"><Copy text={codes.join("\n")} label="Copy codes" /><button type="button" onClick={() => { setCodes([]); setStep("start"); if (onDone) router.replace(onDone); router.refresh(); }} className={gold}>I saved them</button></div>
      </div>
    );
  return (
    <div className="space-y-4">
      <p className="text-soft">{on ? `On. When you sign in, you also type a code from your phone. You have ${spare} spare ${spare === 1 ? "code" : "codes"} left.` : "After your password, you also type a code from your phone. A stolen password is then not enough to get in."}</p>
      {on ? (needed ? <p className="text-[13px] text-soft">The office needs a phone code for everyone, so it cannot be turned off.</p> : <button type="button" onClick={() => setStep("off")} className={plain}>Turn off</button>) : <button type="button" onClick={() => setStep("password")} className={gold}>Set up phone code</button>}
    </div>
  );
}
