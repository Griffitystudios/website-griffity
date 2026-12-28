"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addPerson, changePerson, newPasswordLink, removePerson, removePhoneCode } from "@/app/office/actions";
import { ago, box, call, danger, Dialog, gold, input, Message, pageTitle, plain } from "./ui";

type Person = { id: number; name: string; email: string; role: number; department: number | null; active: boolean; ready: boolean; code: boolean; seen: number | null };
type Department = { id: number; name: string; active: boolean };
type Role = { id: number; name: string; about: string };

export default function People({ me, people, roles, departments }: { me: number; people: Person[]; roles: Role[]; departments: Department[] }) {
  const router = useRouter();
  const [form, setForm] = useState<(Omit<Person, "id" | "ready" | "seen"> & { id: number | null; ready: boolean }) | null>(null);
  const [link, setLink] = useState<{ name: string; email: string; link: string; sent: boolean } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const roleName = (id: number) => roles.find((r) => r.id === id)?.name ?? "";
  const close = () => { setForm(null); setError(""); };

  const run = async <T,>(work: () => Promise<{ ok: true; value: T } | { ok: false; error: string }>) => {
    setBusy(true);
    setError("");
    const r = await call(work);
    setBusy(false);
    if (!r.ok) return setError(r.error), null;
    router.refresh();
    return { value: r.value };
  };
  const save = async () => {
    const f = form!;
    if (f.id === null) {
      const r = await run(() => addPerson(f));
      if (r) { close(); setCopied(false); setLink({ name: f.name, email: f.email, ...r.value }); }
    } else if (await run(() => changePerson(f.id!, f))) close();
  };
  const again = async () => {
    const f = form!;
    const r = await run(() => newPasswordLink(f.id!));
    if (r) { close(); setCopied(false); setLink({ name: f.name, email: f.email, ...r.value }); }
  };

  return (
    <div className="mx-auto max-w-[1000px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>People</h1><p className="mt-1.5 text-soft">Everyone who can sign in here. What they may do depends on their <Link href="/office/roles" className="text-label underline underline-offset-4">role</Link>.</p></div>
        <button type="button" onClick={() => setForm({ id: null, name: "", email: "", role: roles.find((r) => r.name === "Staff")?.id ?? roles[roles.length - 1].id, department: null, active: true, ready: false, code: false })} className={gold}>Invite someone</button>
      </div>
      <ul className={`${box} divide-y divide-ink/10 overflow-hidden`}>
        {people.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => setForm({ ...p })} className="group flex w-full flex-wrap items-center gap-x-6 gap-y-1 px-5 py-3.5 text-left">
              <span className="min-w-0 flex-1"><span className={`block font-medium group-hover:text-label ${p.active ? "" : "text-soft line-through"}`}>{p.name}{p.id === me && <span className="font-normal text-soft"> (you)</span>}</span><span className="block truncate text-[13px] text-soft">{p.email}</span></span>
              <span className="w-[190px] text-[14px]">{roleName(p.role)}<span className="block text-[13px] text-soft">{departments.find((d) => d.id === p.department)?.name ?? "No department"}</span></span>
              <span className="w-[150px] text-[13px] text-soft md:text-right" suppressHydrationWarning>{!p.active ? "Turned off" : !p.ready ? "Invited" : p.seen ? `Seen ${ago(p.seen)}` : "Never signed in"}{p.active && p.code && <span className="block">Phone code on</span>}</span>
            </button>
          </li>
        ))}
      </ul>
      {form && (
        <Dialog title={form.id === null ? "Invite someone" : form.name} onClose={close}>
          <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-4">
            <label className="block text-[14px] font-medium"><span className="mb-1.5 block">Name</span><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} /></label>
            <label className="block text-[14px] font-medium"><span className="mb-1.5 block">Email</span><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={input} /></label>
            <label className="block text-[14px] font-medium"><span className="mb-1.5 block">Department</span><select value={form.department ?? ""} onChange={(e) => setForm({ ...form, department: e.target.value ? Number(e.target.value) : null })} className={input}><option value="">No department</option>{departments.filter((d) => d.active || d.id === form.department).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
            <fieldset><legend className="mb-1.5 text-[14px] font-medium">Role</legend>
              <div className="space-y-2">{roles.map((r) => (
                <label key={r.id} className={`flex cursor-pointer gap-3 rounded-[10px] border px-3.5 py-2.5 ${form.role === r.id ? "border-gold" : "border-ink/15"}`}><input type="radio" name="role" checked={form.role === r.id} onChange={() => setForm({ ...form, role: r.id })} className="mt-1 accent-gold" /><span><span className="block text-[14.5px] font-medium">{r.name}</span><span className="block text-[13px] text-soft">{r.about}</span></span></label>
              ))}</div>
            </fieldset>
            {form.id !== null && form.id !== me && <label className="flex items-center gap-3 text-[14px]"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-4 w-4 accent-gold" />Can sign in</label>}
            {error && <Message bad text={error} />}
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button disabled={busy} className={gold}>{busy ? "Please wait…" : form.id === null ? "Send invitation" : "Save"}</button>
              {form.id !== null && form.active && <button type="button" disabled={busy} onClick={again} className={plain}>{form.ready ? "New password link" : "Send invitation again"}</button>}
              {form.id !== null && form.id !== me && form.code && <button type="button" disabled={busy} onClick={async () => { if (confirm(`Turn off the phone code of ${form.name}? Do this only when they lost their phone.`) && await run(() => removePhoneCode(form.id!))) close(); }} className={plain}>Turn off phone code</button>}
              {form.id !== null && form.id !== me && <button type="button" disabled={busy} onClick={async () => { if (confirm(`Remove ${form.name}? Their articles and other work stay.`) && await run(() => removePerson(form.id!))) close(); }} className={danger}>Remove</button>}
            </div>
          </form>
        </Dialog>
      )}
      {link && (
        <Dialog title={link.sent ? "Email sent" : "Send this link yourself"} onClose={() => setLink(null)}>
          <p>{link.sent ? `${link.name} got an email at ${link.email} with a link to choose a password.` : `The email to ${link.email} could not be sent. Copy the link and send it to ${link.name} yourself.`}</p>
          <p className="mt-2 text-[13px] text-soft">The link works once, for 3 days. Only share it with {link.name}.</p>
          <div className="mt-4 flex gap-2"><input readOnly value={link.link} onFocus={(e) => e.target.select()} aria-label="Link" className={`${input} min-w-0 text-[13px]`} /><button type="button" onClick={async () => { await navigator.clipboard.writeText(link.link).catch(() => prompt("Copy this link:", link.link)); setCopied(true); }} className={gold}>{copied ? "Copied" : "Copy"}</button></div>
        </Dialog>
      )}
    </div>
  );
}
