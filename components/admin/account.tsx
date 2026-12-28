"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { changeAccount } from "@/app/office/actions";
import { box, call, gold, input, Message, pageTitle } from "./ui";

export default function Account({ name, email, role }: { name: string; email: string; role: string }) {
  const router = useRouter();
  const empty = { current: "", password: "", again: "" };
  const [form, setForm] = useState({ name, ...empty });
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const field = (key: keyof typeof form, label: string, type = "text", complete?: string) => <label className="block text-[14px] font-medium"><span className="mb-1.5 block">{label}</span><input type={type} autoComplete={complete} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={input} /></label>;
  return (
    <div className="mx-auto max-w-[560px]">
      <h1 className={pageTitle}>My account</h1>
      <p className="mb-6 mt-1.5 text-soft">{email} · {role}</p>
      <form className={`${box} space-y-5 p-5 md:p-7`} onSubmit={async (e) => { e.preventDefault(); setBusy(true); const r = await call(() => changeAccount(form)); setBusy(false); setNote(r.ok ? { text: r.value } : { text: r.error, bad: true }); if (r.ok) { setForm({ ...form, ...empty }); router.refresh(); } }}>
        {field("name", "Your name", "text", "name")}
        <div className="space-y-5 border-t border-ink/10 pt-5">
          <h2 className="text-[17px] font-semibold">Change password</h2>
          {field("current", "Current password", "password", "current-password")}
          {field("password", "New password", "password", "new-password")}
          {field("again", "New password again", "password", "new-password")}
        </div>
        {note && <Message {...note} />}
        <button disabled={busy} className={gold}>{busy ? "Saving…" : "Save"}</button>
      </form>
    </div>
  );
}
