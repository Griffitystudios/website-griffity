"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { dropAsset, moveAssetItem, saveAssetItem } from "@/app/office/actions";
import { box, call, danger, Dialog, gold, input, Message, pageTitle, plain } from "@/components/admin/ui";
import { montserrat } from "@/fonts";
import { states, stickers, type Asset, type AssetFull, type AssetInput, type AssetState, type AssetStep, type Squares, type AssetMove, type StickerSize } from "@/lib/office/asset-words";
import { Empty } from "./amber-says";
import { day } from "./references";
import { cash, plainMoney } from "./time";

const label = "block text-[14px] font-medium";
const Field = ({ text, hint, wide, children }: { text: string; hint?: string; wide?: boolean; children: React.ReactNode }) => <label className={`${label} ${wide ? "md:col-span-2" : ""}`}><span className="mb-1.5 block">{text}</span>{children}{hint && <span className="mt-1.5 block text-[13px] font-normal text-soft">{hint}</span>}</label>;
const box22 = "h-[18px] w-[18px] shrink-0 accent-gold";
const People = ({ names }: { names: string[] }) => <datalist id="asset-people">{names.map((n) => <option key={n} value={n} />)}</datalist>;
type Sheet = { /** Printed on the large stickers */ phone: string; /** On the test site the codes lead to the test site */ test: boolean };

function AssetForm({ asset: a, names, admin, onDone, onClose }: { asset?: AssetFull; names: string[]; admin: boolean; onDone: (id: number) => void; onClose: () => void }) {
  const [v, setV] = useState<AssetInput>({ name: a?.name ?? "", category: a?.category ?? "", serial: a?.serial ?? "", bought: a?.bought ?? "", price: plainMoney(a?.price ?? 0), note: a?.note ?? "", holder: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key: keyof AssetInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [key]: e.target.value });
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    const r = await call(() => saveAssetItem(a?.id ?? null, v));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    onDone(r.value);
  };
  return (
    <Dialog title={a ? "Change" : "New asset"} onClose={onClose}>
      <form onSubmit={save} className="grid gap-4 md:grid-cols-2">
        <Field text="Name" wide><input required maxLength={120} value={v.name} onChange={set("name")} placeholder="MacBook Air M3" className={input} /></Field>
        <Field text="Kind (optional)"><input maxLength={60} value={v.category} onChange={set("category")} placeholder="Laptop" className={input} /></Field>
        <Field text="Serial number (optional)"><input maxLength={120} value={v.serial} onChange={set("serial")} className={input} /></Field>
        {!a && <Field text="Who has it (optional)" hint="Empty means it is in store." wide><input maxLength={120} list="asset-people" value={v.holder} onChange={set("holder")} className={input} /></Field>}
        <Field text="Bought on (optional)"><input type="date" value={v.bought} onChange={set("bought")} className={input} /></Field>
        {admin && <Field text="Price in rupees (optional)"><input inputMode="decimal" value={v.price} onChange={set("price")} className={input} /></Field>}
        <Field text="Note (optional)" wide><textarea rows={3} maxLength={2000} value={v.note} onChange={set("note")} className={input} /></Field>
        {admin && <p className="text-[13px] text-soft md:col-span-2">Only super admins see the price.</p>}
        {error && <div className="md:col-span-2"><Message text={error} bad /></div>}
        <div className="flex gap-3 md:col-span-2"><button disabled={busy} className={gold}>{busy ? "Saving…" : "Save"}</button><button type="button" onClick={onClose} className={plain}>Cancel</button></div>
      </form>
      <People names={names} />
    </Dialog>
  );
}

function PrintStickers({ ids, size: start, phone, test, onClose }: Sheet & { ids: number[]; size?: StickerSize; onClose: () => void }) {
  const [size, setSize] = useState<StickerSize>(start ?? "large");
  const [paper, setPaper] = useState("a4");
  const [skip, setSkip] = useState("");
  const on = stickers[size].across * stickers[size].down;
  return (
    <Dialog title={ids.length === 1 ? "Print the sticker" : `Print ${ids.length} stickers`} onClose={onClose}>
      <div className="grid gap-4">
        {test && <Message text="This is the test site. Codes from here open the test site, so do not stick them on real things." bad />}
        <Field text="Size"><select value={size} onChange={(e) => setSize(e.target.value as StickerSize)} className={input}><option value="large">Large, 50 × 25 mm. Laptops, cameras, furniture</option><option value="small">Small, 20 × 20 mm. Chargers and small things</option></select></Field>
        <Field text="Paper"><select value={paper} onChange={(e) => setPaper(e.target.value)} className={input}><option value="a4">A4 sticker paper, {on} on a page</option><option value="label">Label printer, one sticker on a page</option></select></Field>
        {paper === "a4" && <Field text="Places already used (optional)" hint="For a page you printed before. The new stickers start after them."><input type="number" min={0} max={on - 1} value={skip} onChange={(e) => setSkip(e.target.value)} placeholder="0" className={input} /></Field>}
        {size === "large" && <p className="text-[14px] text-soft">The phone number on them is {phone}. It is the first one under Settings → Company details on papers.</p>}
        <p className="text-[14px] text-soft">Print at 100% or “Actual size”, not “Fit to page”. Scan one with your phone before you print many.</p>
        <div className="flex gap-3"><a href={`/office/asset-stickers?ids=${ids.join(",")}&size=${size}&paper=${paper}&skip=${paper === "a4" ? Number(skip) || 0 : 0}`} target="_blank" className={gold}>Open the PDF</a><button type="button" onClick={onClose} className={plain}>Close</button></div>
      </div>
    </Dialog>
  );
}

export function AssetList({ assets, names, admin, canAdd, ...sheet }: Sheet & { assets: Asset[]; names: string[]; admin: boolean; canAdd: boolean }) {
  const router = useRouter();
  const [show, setShow] = useState<AssetState | "All">("All");
  const [search, setSearch] = useState("");
  const [ticked, setTicked] = useState<number[]>([]);
  const [open, setOpen] = useState<"new" | "print" | null>(null);
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const found = assets.filter((a) => (show === "All" || a.state === show) && words.every((w) => `${a.number} ${a.name} ${a.category} ${a.holder} ${a.department ?? ""}`.toLowerCase().includes(w)));
  // Only what still exists
  const chosen = ticked.filter((id) => assets.some((a) => a.id === id)), all = found.length > 0 && found.every((a) => chosen.includes(a.id));
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className={pageTitle}>Assets</h1><p className="mt-1.5 max-w-[560px] text-soft">Laptops, phones, furniture and other things we own, and who has them. Tick the ones that need a sticker.</p></div>
        <div className="flex flex-wrap gap-2.5">{chosen.length > 0 && <button type="button" onClick={() => setOpen("print")} className={gold}>Print {chosen.length === 1 ? "1 sticker" : `${chosen.length} stickers`}</button>}{canAdd && assets.length > 0 && <button type="button" onClick={() => setOpen("new")} className={chosen.length ? plain : gold}>New asset</button>}</div>
      </div>
      {!canAdd && <p className={`${box} mb-5 px-5 py-4 text-[14px]`}>You are not in a department yet. Ask an admin to choose one for you under People.</p>}
      {assets.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {(["All", ...states] as const).map((s) => { const n = s === "All" ? assets.length : assets.filter((a) => a.state === s).length; return (n > 0 || s === "All") && <button key={s} type="button" aria-pressed={show === s} onClick={() => setShow(s)} className={`rounded-full border px-4 py-1.5 text-[14px] ${show === s ? "border-gold bg-card font-medium" : "border-ink/15 text-soft hover:border-gold"}`}>{s} {n}</button>; })}
          {assets.length > 6 && <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" aria-label="Search" className={`${input} md:ml-auto md:max-w-[260px]`} />}
        </div>
      )}
      {found.length ? (
        <div className={`${box} overflow-hidden`}>
          <label className="flex cursor-pointer items-center gap-4 border-b border-ink/10 px-5 py-3 text-[13px] text-soft"><input type="checkbox" checked={all} onChange={() => setTicked(all ? chosen.filter((id) => !found.some((a) => a.id === id)) : [...new Set([...chosen, ...found.map((a) => a.id)])])} className={box22} />Tick all</label>
          <ul className="divide-y divide-ink/10">{found.map((a) => (
            <li key={a.id} className="flex items-center">
              <label className="cursor-pointer self-stretch py-4 pl-5 pr-4"><input type="checkbox" aria-label={`Sticker for ${a.name}`} checked={chosen.includes(a.id)} onChange={() => setTicked(chosen.includes(a.id) ? chosen.filter((id) => id !== a.id) : [...chosen, a.id])} className={`${box22} mt-1`} /></label>
              <Link href={`/office/assets/${a.id}`} className="grid min-w-0 flex-1 gap-x-6 gap-y-0.5 py-3.5 pr-5 hover:text-label md:grid-cols-[minmax(0,1.5fr)_150px_minmax(0,1fr)_120px] md:items-center">
                <span className="min-w-0"><span className="block font-medium [overflow-wrap:anywhere]">{a.name}</span>{(a.category || a.department) && <span className="block text-[13px] text-soft">{[a.category, a.department].filter(Boolean).join(" · ")}</span>}</span>
                <span className="text-[14px] font-medium tabular-nums">{a.number}</span>
                <span className={`text-[14px] [overflow-wrap:anywhere] ${a.holder ? "" : "text-soft max-md:hidden"}`}>{a.holder || "Nobody"}</span>
                <span className={`text-[14px] md:text-right ${a.state === "In use" ? "text-soft" : a.state === "Lost or gone" ? "text-red-500" : "text-label"}`}>{a.state}</span>
              </Link>
            </li>))}</ul>
        </div>
      ) : assets.length ? <p className={`${box} px-5 py-10 text-center text-soft`}>Nothing found.</p> : <Empty title="No assets yet" text="Add the first laptop or camera, print its sticker and put it on." action={canAdd && "New asset"} onAction={() => setOpen("new")} />}
      {open === "new" && <AssetForm names={names} admin={admin} onClose={() => setOpen(null)} onDone={(id) => router.push(`/office/assets/${id}`)} />}
      {open === "print" && <PrintStickers ids={chosen} {...sheet} onClose={() => setOpen(null)} />}
    </div>
  );
}

const steps: Record<AssetMove, { button: string; title: string; note: string }> = {
  given: { button: "Give it to someone", title: "Give it to someone", note: "Note (optional)" },
  repair: { button: "Needs repair", title: "It needs repair", note: "What is broken? (optional)" },
  store: { button: "Back in store", title: "Back in store", note: "Note (optional)" },
  lost: { button: "Lost or gone", title: "Lost or gone", note: "What happened? (optional)" },
};
/** In the office, and on the page that opens when someone of the team scans the sticker (`big`) */
export function AssetMoves({ id, state, names, big, onDone }: { id: number; state: AssetState; names: string[]; big?: boolean; onDone?: () => void }) {
  const router = useRouter();
  const [open, setOpen] = useState<AssetMove | null>(null);
  const [person, setPerson] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const close = () => { setOpen(null); setPerson(""); setNote(""); setError(""); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    const r = await call(() => moveAssetItem(id, open!, { person, note }));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    close(); onDone?.(); router.refresh();
  };
  const now: Record<AssetState, AssetMove> = { "In use": "given", "In store": "store", "Being repaired": "repair", "Lost or gone": "lost" };
  const shown = (["given", "repair", "store", "lost"] as const).filter((s) => s === "given" || s !== now[state]);
  return (
    <>
      {shown.map((s) => <button key={s} type="button" onClick={() => setOpen(s)} className={big ? `${s === "given" ? "btn-gold" : "btn-line"} uppercase` : s === "given" ? gold : plain}>{steps[s].button}</button>)}
      {open && (
        <Dialog title={steps[open].title} onClose={close}>
          <form onSubmit={save} className="grid gap-4">
            {open === "given" && <Field text="Who gets it?" hint="Choose someone of the team, or write another name."><input required autoFocus maxLength={120} list="asset-people" value={person} onChange={(e) => setPerson(e.target.value)} className={input} /></Field>}
            <Field text={steps[open].note}><textarea rows={3} maxLength={400} value={note} onChange={(e) => setNote(e.target.value)} className={input} /></Field>
            {error && <Message text={error} bad />}
            <div className="flex gap-3"><button disabled={busy} className={gold}>{busy ? "Saving…" : "Save"}</button><button type="button" onClick={close} className={plain}>Cancel</button></div>
          </form>
          <People names={names} />
        </Dialog>
      )}
    </>
  );
}

/** The large sticker as it is printed, in millimetres */
const Sticker = ({ number, phone, squares }: { number: string; phone: string; squares: Squares }) => (
  <svg viewBox="0 0 50 25" role="img" aria-label={`Sticker ${number}`} className="w-full rounded-[10px] border border-ink/10 bg-white" fill="#04202f">
    <path transform={`translate(3 3) scale(${19 / squares.size})`} d={squares.path} />
    <text x="25" y="6.6" fontSize="2.35" className={montserrat.className}><tspan fontWeight="600">GRIFFITY</tspan><tspan fontWeight="300">STUDIOS</tspan></text>
    <rect x="25" y="8.4" width="5" height=".45" fill="#dba039" />
    <text x="25" y="13.7" fontSize="3.4" fontWeight="600">{number}</text><text x="25" y="17.9" fontSize="1.9">Scan if found</text><text x="25" y="20.8" fontSize="1.9" fontWeight="500">{phone}</text>
  </svg>
);

export function AssetPage({ asset: a, steps: list, squares, names, admin, level, ...sheet }: Sheet & { asset: AssetFull; steps: AssetStep[]; squares: Squares; names: string[]; admin: boolean; level: number }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [print, setPrint] = useState<StickerSize | null>(null);
  const [error, setError] = useState("");
  const remove = async () => {
    if (!window.confirm(`Remove “${a.name}” from the list? Its number is not used again.`)) return;
    const r = await call(() => dropAsset(a.id));
    if (!r.ok) return setError(r.error);
    router.push("/office/assets");
  };
  const facts = ([["Who has it", a.holder ? `${a.holder}, since ${a.since}` : "Nobody"], ["Kind", a.category], ["Serial", a.serial], ["Bought", a.bought && day(a.bought)], ["Price", a.price !== null && cash(a.price)], ["Department", a.department], ["Note", a.note]] as [string, string | false | null][]).filter(([, v]) => v);
  return (
    <div className="mx-auto max-w-[1100px]">
      <p className="mb-3 text-[14px]"><Link href="/office/assets" className="text-soft hover:text-label">← Assets</Link></p>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0"><h1 className={`${pageTitle} [overflow-wrap:anywhere]`}>{a.name}</h1><p className="mt-1.5 text-soft">{a.number} · {a.state}</p></div>
        <div className="flex flex-wrap gap-2.5"><AssetMoves id={a.id} state={a.state} names={names} /></div>
      </div>
      {error && <div className="mb-4"><Message text={error} bad /></div>}
      <div className="mb-8 grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_340px]">
        <div className={box}>
          <dl className="divide-y divide-ink/10 px-5">{facts.map(([k, v]) => <div key={k} className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 py-3.5 text-[15px]"><dt className="text-soft">{k}</dt><dd className="whitespace-pre-line font-medium [overflow-wrap:anywhere]">{v}</dd></div>)}</dl>
          <div className="flex gap-5 border-t border-ink/10 px-5 py-3.5 text-[14px]"><button type="button" onClick={() => setEditing(true)} className="text-label hover:underline">Change</button>{level >= 3 && <button type="button" onClick={remove} className="text-soft hover:text-red-500">Remove</button>}</div>
        </div>
        <div className={`${box} p-4`}><Sticker number={a.number} phone={sheet.phone} squares={squares} /><div className="mt-4 flex flex-wrap gap-2.5"><button type="button" onClick={() => setPrint("large")} className={gold}>Large sticker</button><button type="button" onClick={() => setPrint("small")} className={plain}>Small</button></div></div>
      </div>
      <h2 className="mb-3 text-[18px] font-semibold">Who had it</h2>
      <ul className={`${box} divide-y divide-ink/10`}>{list.map((s) => <li key={s.id} className="px-5 py-3.5"><p className="font-medium [overflow-wrap:anywhere]">{s.words}</p><p className="mt-0.5 whitespace-pre-line text-[13px] text-soft [overflow-wrap:anywhere]">{s.note && `${s.note}\n`}By {s.by}, {s.day}</p></li>)}</ul>
      {editing && <AssetForm asset={a} names={names} admin={admin} onClose={() => setEditing(false)} onDone={() => { setEditing(false); router.refresh(); }} />}
      {print && <PrintStickers ids={[a.id]} size={print} {...sheet} onClose={() => setPrint(null)} />}
    </div>
  );
}
