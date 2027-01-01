"use client";

import { useActionState, useState } from "react";
import { choosePassword, signIn, typeCode } from "@/app/office/actions";
import Amber from "@/components/site/amber";
import { Wordmark } from "@/components/site/header";
import { box, gold, input, Message } from "./ui";

export const Card = ({ title, amber, children }: { title: string; /** Looks over the edge of the box */ amber?: React.ReactNode; children: React.ReactNode }) => (
  <main className="flex min-h-dvh flex-col items-center justify-center px-5 py-12">
    <Wordmark className="text-[24px]" />
    {amber}
    <div className={`${box} ${amber ? "" : "mt-8"} w-full max-w-[400px] p-6 md:p-8`}><h1 className="mb-5 text-[22px] font-semibold">{title}</h1>{children}</div>
  </main>
);
const Label = ({ text, children }: { text: string; children: React.ReactNode }) => <label className="mb-4 block text-[14px] font-medium"><span className="mb-1.5 block">{text}</span>{children}</label>;

export function SignInForm({ empty }: { empty: boolean }) {
  const [state, action, busy] = useActionState(signIn, null);
  const [show, setShow] = useState(false);
  const [secret, setSecret] = useState(false);
  // She watches the email, covers her eyes for the password, and looks with one eye when it is shown
  const pose = !secret ? "look" : show ? "peek" : "hide";
  return (
    <Card title="Sign in" amber={<div aria-hidden className="relative z-10 mt-7 flex h-[117px] items-end">{(["look", "hide", "peek"] as const).map((p) => <Amber key={p} now pose={p} className={`${p === "look" ? "-mb-[13px] [--h:130px]" : "-mb-px [--h:117px]"} ${p === pose ? "" : "!hidden"}`} />)}</div>}>
      {empty && <p className="mb-5 rounded-[10px] bg-gold/10 px-4 py-3 text-[14px]">There is no account yet. Make the first one with the command from the setup steps.</p>}
      <form action={action}>
        <Label text="Email"><input name="email" type="email" autoComplete="username" required onFocus={() => setSecret(false)} className={input} /></Label>
        <Label text="Password"><span className="relative block"><input name="password" type={show ? "text" : "password"} autoComplete="current-password" required onFocus={() => setSecret(true)} className={`${input} pr-[70px]`} /><button type="button" aria-pressed={show} aria-label="Show the password" onClick={() => { setShow(!show); setSecret(true); }} className="absolute inset-y-0 right-0 px-4 text-[13px] font-normal text-soft hover:text-ink">{show ? "Hide" : "Show"}</button></span></Label>
        {state && <div className="mb-4"><Message bad text={state.error} /></div>}
        <button disabled={busy} className={`${gold} w-full py-3`}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
      <p className="mt-5 text-[13px] text-soft">Forgot your password? Ask an admin for a new link.</p>
    </Card>
  );
}

export function PasswordForm({ token, name, email }: { token: string; name: string; email: string }) {
  const [state, action, busy] = useActionState(choosePassword, null);
  return (
    <Card title={`Hi ${name.split(" ")[0]}, choose a password`}>
      <form action={action}>
        <input type="hidden" name="token" value={token} />
        <Label text="Email"><input value={email} readOnly autoComplete="username" className={`${input} text-soft`} /></Label>
        <Label text="New password"><input name="password" type="password" autoComplete="new-password" minLength={10} required className={input} /></Label>
        <Label text="Again"><input name="again" type="password" autoComplete="new-password" minLength={10} required className={input} /></Label>
        <p className="mb-4 text-[13px] text-soft">At least 10 letters or numbers.</p>
        {state && <div className="mb-4"><Message bad text={state.error} /></div>}
        <button disabled={busy} className={`${gold} w-full py-3`}>{busy ? "Saving…" : "Save and sign in"}</button>
      </form>
    </Card>
  );
}

export function CodeForm() {
  const [state, action, busy] = useActionState(typeCode, null);
  return (
    <Card title="Code from your phone">
      <form action={action}>
        <Label text="Open Google Authenticator and type the 6 numbers"><input name="code" autoFocus required inputMode="numeric" autoComplete="one-time-code" maxLength={14} className={`${input} text-[20px] tracking-[0.15em]`} /></Label>
        {state && <div className="mb-4"><Message bad text={state.error} /></div>}
        <button disabled={busy} className={`${gold} w-full py-3`}>{busy ? "Checking…" : "Sign in"}</button>
      </form>
      <p className="mt-5 text-[13px] text-soft">Lost your phone? Type one of your spare codes, or ask an admin. <a href="/office/login" className="text-label underline underline-offset-4">Use another account</a></p>
    </Card>
  );
}
