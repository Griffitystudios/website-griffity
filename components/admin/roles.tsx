"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { removeRole, saveRole } from "@/app/office/actions";
import { levelLabel, levels, sections, type Level, type Permissions } from "@/lib/cms/schema";
import { box, call, danger, Dialog, gold, input, Message, pageTitle } from "./ui";

type Role = { id: number; name: string; about: string; admin: boolean; people: number; permissions: Permissions };

export default function Roles({ roles }: { roles: Role[] }) {
  const router = useRouter();
  const [form, setForm] = useState<{ id: number | null; name: string; about: string; permissions: Permissions } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const done = async (work: () => Promise<{ ok: true; value: unknown } | { ok: false; error: string }>) => {
    setBusy(true);
    const r = await call(work);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setForm(null);
    setError("");
    router.refresh();
  };
  const sum = (p: Permissions) => [3, 2, 1].map((l) => ({ l: l as Level, names: sections.filter((s) => s.group === "Website" && s.key !== "media" && (p[s.key] ?? 0) === l).map((s) => s.label) })).filter((g) => g.names.length);
  return (
    <div className="mx-auto max-w-[1000px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>Roles</h1><p className="mt-1.5 text-soft">What each kind of person may do. Changes work at once for everyone with that role.</p></div>
        <button type="button" onClick={() => setForm({ id: null, name: "", about: "", permissions: {} })} className={gold}>New role</button>
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {roles.map((r) => (
          <li key={r.id} className={`${box} flex flex-col p-5`}>
            <div className="flex items-baseline justify-between gap-3"><h2 className="text-[19px] font-semibold">{r.name}</h2><span className="text-[13px] text-soft">{r.people} {r.people === 1 ? "person" : "people"}</span></div>
            <p className="mt-1 text-[14px] text-soft">{r.about}</p>
            <div className="mt-4 flex-1 space-y-2.5 text-[14px]">{r.admin ? <p>Can do everything. This role cannot be changed.</p> : <>{sections.filter((s) => s.group === "Office" && r.permissions[s.key]).map((s) => <p key={s.key}><span className="block text-[12.5px] font-semibold text-label">{s.label}</span>{levelLabel(s.key, r.permissions[s.key]!)}</p>)}{sum(r.permissions).map((g) => <p key={g.l}><span className="block text-[12.5px] font-semibold text-label">Website: {levels[g.l].label.toLowerCase()}</span>{g.names.join(", ")}</p>)}</>}</div>
            {!r.admin && <button type="button" onClick={() => setForm({ id: r.id, name: r.name, about: r.about, permissions: { ...r.permissions } })} className="mt-4 self-start text-[14px] font-medium text-label hover:underline">Change</button>}
          </li>
        ))}
      </ul>
      {form && (
        <Dialog title={form.id === null ? "New role" : `Change ${form.name}`} onClose={() => { setForm(null); setError(""); }}>
          <form onSubmit={(e) => { e.preventDefault(); done(() => saveRole(form.id, form)); }} className="space-y-4">
            <label className="block text-[14px] font-medium"><span className="mb-1.5 block">Name</span><input required maxLength={40} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} placeholder="Writer" /></label>
            <label className="block text-[14px] font-medium"><span className="mb-1.5 block">What is it for?</span><input maxLength={160} value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} className={input} /></label>
            <div className="divide-y divide-ink/10 border-y border-ink/10">
              {sections.map((s, i) => (
                <div key={s.key}>{sections[i - 1]?.group !== s.group && <p className="pb-1 pt-4 text-[12.5px] font-semibold text-label">{s.group}</p>}
                <label className="flex items-center justify-between gap-4 py-2 text-[14px]"><span>{s.label}</span>
                  <select value={form.permissions[s.key] ?? 0} onChange={(e) => setForm({ ...form, permissions: { ...form.permissions, [s.key]: Number(e.target.value) as Level } })} className={`${input} w-[200px] shrink-0 py-1.5 text-[14px]`}>
                    {levels.filter((l) => l.value === 0 || levelLabel(s.key, l.value) !== levelLabel(s.key, (l.value - 1) as Level)).map((l) => <option key={l.value} value={l.value}>{levelLabel(s.key, l.value)}</option>)}
                  </select>
                </label></div>
              ))}
            </div>
            <p className="text-[13px] text-soft">Only a super admin can manage people, roles and settings.</p>
            {error && <Message bad text={error} />}
            <div className="flex gap-2.5"><button disabled={busy} className={gold}>{busy ? "Saving…" : "Save role"}</button>{form.id !== null && <button type="button" disabled={busy} onClick={() => confirm(`Remove the role ${form.name}?`) && done(() => removeRole(form.id!))} className={danger}>Remove</button>}</div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
