"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { portalSignIn } from "@/app/portal/actions";
import { box, call, gold, input, Message, pageTitle } from "@/components/admin/ui";

export function PortalLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError("");
    const r = await call(() => portalSignIn(email, password));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.push("/portal");
    router.refresh();
  };
  return (
    <div className="mx-auto mt-10 max-w-[420px]">
      <p className="text-[13px] text-soft">Griffity Studios · Client portal</p>
      <h1 className={`${pageTitle} mt-2`}>Sign in</h1>
      <form onSubmit={submit} className={`${box} mt-8 grid gap-5 p-6`}>
        <label className="block text-[14px] font-medium"><span className="mb-1.5 block">Email</span><input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={input} /></label>
        <label className="block text-[14px] font-medium"><span className="mb-1.5 block">Password</span><input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={input} /></label>
        {error && <Message text={error} bad />}
        <button type="submit" disabled={busy} className={gold}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );
}
