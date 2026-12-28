"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { savePortalAccount, setPortalAccountActive } from "@/app/office/actions";
import { box, call, gold, input, Message, plain } from "@/components/admin/ui";

type Account = { id: number; email: string; active: boolean; lastIn: number | null };

export function PortalPanel({ clientId, account }: { clientId: number; account: Account | null }) {
  const router = useRouter();
  const [email, setEmail] = useState(account?.email ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError(""); setNote("");
    const r = await call(() => savePortalAccount(clientId, email, password));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setPassword("");
    setNote("Saved. Give the client this email and password yourself.");
    router.refresh();
  };
  const toggle = async () => {
    if (!account) return;
    setBusy(true); setError(""); setNote("");
    const r = await call(() => setPortalAccountActive(clientId, !account.active));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.refresh();
  };
  return (
    <section className={`${box} p-5 md:p-7`}>
      <h2 className="text-[18px] font-semibold">Client portal</h2>
      <p className="mt-1.5 max-w-[620px] text-[14px] text-soft">The client signs in to see their own projects and invoices. Nothing else in the office is open to them. Email is not sent yet, so give them the sign-in details yourself.</p>
      {account && <p className="mt-3 text-[14px] text-soft">{account.active ? "On" : "Off"}{account.lastIn ? ` · last signed in ${new Date(account.lastIn).toLocaleDateString("en-GB")}` : " · not signed in yet"}</p>}
      <form onSubmit={save} className="mt-5 grid gap-5 md:grid-cols-2">
        <label className="block text-[14px] font-medium"><span className="mb-1.5 block">Email to sign in with</span><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={input} /></label>
        <label className="block text-[14px] font-medium"><span className="mb-1.5 block">{account ? "New password (leave empty to keep the current one)" : "Password (at least 10 characters)"}</span><input type="password" autoComplete="new-password" required={!account} minLength={account ? undefined : 10} value={password} onChange={(e) => setPassword(e.target.value)} className={input} /></label>
        {error && <div className="md:col-span-2"><Message text={error} bad /></div>}
        {note && <p className="text-[14px] text-soft md:col-span-2">{note}</p>}
        <div className="flex flex-wrap gap-3 md:col-span-2">
          <button type="submit" disabled={busy} className={gold}>{busy ? "Saving…" : account ? "Save login" : "Create login"}</button>
          {account && <button type="button" disabled={busy} onClick={toggle} className={plain}>{account.active ? "Turn off" : "Turn on"}</button>}
        </div>
      </form>
    </section>
  );
}
