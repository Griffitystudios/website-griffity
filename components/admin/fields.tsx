"use client";

import { useId, useState } from "react";
import { LuArrowDown, LuArrowUp, LuFilm, LuPlus, LuTrash2, LuX } from "react-icons/lu";
import { current, isShown, type Field } from "@/lib/cms/schema";
import CoverPreview, { useDrawn, type CoverOf } from "./cover-preview";
import { Picker } from "./media-picker";
import RichText from "./rich-text";
import { input, plain } from "./ui";

export type Data = Record<string, unknown>;
export type Extra = { canUpload: boolean; articles: { slug: string; title: string }[]; cover?: CoverOf };
type Props = { field: Field; data: Data; set: (changes: Data) => void; extra: Extra };

const text = (v: unknown) => (typeof v === "string" ? v : "");
const rows = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);
const moved = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};
const src = (url: string) => (/^\/(images|media|video)\/.*\.(jpe?g|png|webp|avif)$/i.test(url) ? `/_next/image?url=${encodeURIComponent(url)}&w=640&q=75` : url);

const RowTools = ({ i, last, what, onMove, onRemove }: { i: number; last: number; what: string; onMove: (to: number) => void; onRemove: () => void }) => {
  const tool = "rounded-[7px] p-1.5 text-[16px] text-soft hover:text-ink disabled:opacity-25";
  return (
    <span className="flex shrink-0">
      <button type="button" aria-label={`Move ${what} ${i + 1} up`} disabled={i === 0} onClick={() => onMove(i - 1)} className={tool}><LuArrowUp /></button>
      <button type="button" aria-label={`Move ${what} ${i + 1} down`} disabled={i === last} onClick={() => onMove(i + 1)} className={tool}><LuArrowDown /></button>
      <button type="button" aria-label={`Remove ${what} ${i + 1}`} onClick={onRemove} className={`${tool} hover:text-red-500`}><LuTrash2 /></button>
    </span>
  );
};

/** All fields of a form, with titles where a new block starts. */
export function Fields({ fields, data, set, extra }: { fields: Field[]; data: Data; set: (changes: Data) => void; extra: Extra }) {
  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-5 md:grid-cols-2">
      {fields.filter((f) => isShown(f, data)).map((f, i) => (
        <div key={f.name} className={`min-w-0 ${f.half ? "" : "md:col-span-2"} ${f.section ? "contents" : ""}`}>
          {f.section && <h2 className={`text-[18px] font-semibold md:col-span-2 ${i ? "mt-5 border-t border-ink/10 pt-7" : ""}`}>{f.section}</h2>}
          {f.section ? <div className={`min-w-0 ${f.half ? "" : "md:col-span-2"}`}><One field={f} data={data} set={set} extra={extra} /></div> : <One field={f} data={data} set={set} extra={extra} />}
        </div>
      ))}
    </div>
  );
}

/** What the chosen look still needs, right under the buttons */
function LookNote() {
  const note = useDrawn()?.note;
  return note ? <p role="status" className="mt-2.5 text-[14px] leading-[1.45] text-label">{note}</p> : null;
}

function One({ field: f, data, set, extra }: Props) {
  const id = useId();
  const value = data[f.name];
  const put = (v: unknown) => set({ [f.name]: v });
  const help = f.help && <p id={`${id}-help`} className="mt-1.5 text-[13px] leading-[1.45] text-soft">{f.help}</p>;
  const label = <span className="mb-1.5 flex items-baseline justify-between text-[14px] font-medium"><span>{f.label}{f.required && <span className="text-label" aria-hidden> *</span>}</span>{f.max && (f.type === "text" || f.type === "textarea") && text(value).length > f.max * 0.8 ? <span className={`text-[12px] font-normal ${text(value).length > f.max ? "text-red-500" : "text-soft"}`}>{text(value).length} / {f.max}</span> : null}</span>;
  const common = { id, "aria-describedby": f.help ? `${id}-help` : undefined, placeholder: f.placeholder, className: input };

  switch (f.type) {
    case "switch":
      return (
        <div className="pt-1 md:pt-7"><label htmlFor={id} className="flex cursor-pointer items-center gap-3 text-[14px] font-medium">
          <input id={id} type="checkbox" role="switch" checked={f.on ? value !== false : value === true} onChange={(e) => put(e.target.checked)} className="peer sr-only" aria-describedby={f.help ? `${id}-help` : undefined} />
          <span className="relative h-6 w-11 shrink-0 rounded-full bg-ink/20 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-gold peer-checked:after:translate-x-5 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold" />{f.label}
        </label>{help}</div>
      );
    case "pills": {
      const chosen = current(data, f.name);
      return (
        <fieldset><legend className="w-full">{label}</legend>
          <div className="flex flex-wrap gap-2">{f.options!.map((o) => <button key={o} type="button" aria-pressed={o === chosen} onClick={() => put(o)} className={`${choice} ${o === chosen ? "border-gold bg-gold text-navy" : "border-ink/20 hover:border-gold"}`}>{o}</button>)}</div>
          {f.name === "look" && <LookNote />}
          {help}
        </fieldset>
      );
    }
    case "choices": {
      const chosen = rows<string>(value);
      return (
        <fieldset><legend className="w-full">{label}</legend>
          <div className="flex flex-wrap gap-2">{f.options!.map((o) => { const on = chosen.includes(o); return <button key={o} type="button" aria-pressed={on} onClick={() => put(on ? chosen.filter((x) => x !== o) : f.options!.filter((x) => x === o || chosen.includes(x)))} className={`${choice} ${on ? "border-gold text-label" : "border-ink/20 text-soft hover:border-ink/50"}`}>{o}{on ? " ✓" : ""}</button>; })}</div>
          {help}
        </fieldset>
      );
    }
    case "colour":
      return <Colour value={text(value)} put={put} label={label} help={help} />;
    case "cover":
      return extra.cover ? <div>{label}<CoverPreview data={data} of={extra.cover} />{help}</div> : null;
    case "textarea":
      return <div><label htmlFor={id}>{label}</label><textarea {...common} rows={(f.max ?? 0) > 600 ? 6 : 3} value={text(value)} onChange={(e) => put(e.target.value)} className={`${input} resize-y [field-sizing:content]`} />{help}</div>;
    case "select":
      return <div><label htmlFor={id}>{label}</label><select {...common} value={text(value)} onChange={(e) => put(e.target.value)}><option value="">Choose…</option>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>{help}</div>;
    case "article":
      return <div><label htmlFor={id}>{label}</label><select {...common} value={text(value)} onChange={(e) => put(e.target.value)}><option value="">None</option>{extra.articles.map((a) => <option key={a.slug} value={a.slug}>{a.title}</option>)}</select>{help}</div>;
    case "richtext":
      return <div>{label}<RichText value={text(value)} onChange={put} canUpload={extra.canUpload} label={f.label} small={f.label === "Text"} />{help}</div>;
    case "image": case "video":
      return <FileField field={f} data={data} set={set} extra={extra} label={label} help={help} />;
    case "images":
      return <Images field={f} data={data} set={set} extra={extra} label={label} help={help} />;
    case "list": {
      const list = rows<string>(value);
      return (
        <fieldset><legend className="w-full">{label}</legend>
          <ul className="space-y-2">
            {list.map((v, i) => (
              <li key={i} className="flex items-center gap-1.5">
                <input value={v} aria-label={`${f.item} ${i + 1}`} onChange={(e) => put(list.map((x, k) => (k === i ? e.target.value : x)))}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (list.length < (f.limit ?? 50)) { put([...list.slice(0, i + 1), "", ...list.slice(i + 1)]); const ul = e.currentTarget.closest("ul"); setTimeout(() => ul?.querySelectorAll("input")[i + 1]?.focus()); } } }} className={input} />
                <RowTools i={i} last={list.length - 1} what={f.item!} onMove={(to) => put(moved(list, i, to))} onRemove={() => put(list.filter((_, k) => k !== i))} />
              </li>
            ))}
          </ul>
          {list.length < (f.limit ?? 50) && <button type="button" onClick={() => put([...list, ""])} className={`${plain} ${list.length ? "mt-2.5" : ""}`}><LuPlus />Add {f.item}</button>}
          {help}
        </fieldset>
      );
    }
    case "group": {
      const list = rows<Data>(value);
      return (
        <fieldset><legend className="w-full">{label}</legend>
          <ul className="space-y-3">
            {list.map((row, i) => (
              <li key={(row.__key as string) ?? i} className="rounded-[12px] border border-ink/10 p-3.5 md:p-4">
                <div className="mb-2 flex items-center justify-between"><span className="text-[13px] font-medium capitalize text-soft">{f.item} {i + 1}</span><RowTools i={i} last={list.length - 1} what={f.item!} onMove={(to) => put(moved(list, i, to))} onRemove={() => put(list.filter((_, k) => k !== i))} /></div>
                <Fields fields={f.fields!} data={row} set={(changes) => put(list.map((x, k) => (k === i ? { ...x, ...changes } : x)))} extra={extra} />
              </li>
            ))}
          </ul>
          {list.length < (f.limit ?? 50) && <button type="button" onClick={() => put([...list, { __key: crypto.randomUUID() }])} className={`${plain} ${list.length ? "mt-3" : ""}`}><LuPlus />Add {f.item}</button>}
          {help}
        </fieldset>
      );
    }
    default:
      return (
        <div><label htmlFor={id}>{label}</label>
          <input {...common} type={f.type === "date" ? "date" : f.type === "email" ? "email" : "text"} inputMode={f.type === "url" ? "url" : undefined} list={f.suggestions ? `${id}-list` : undefined} value={text(value)} onChange={(e) => put(e.target.value)} />
          {f.suggestions && <datalist id={`${id}-list`}>{f.suggestions.map((s) => <option key={s} value={s} />)}</datalist>}
          {help}
        </div>
      );
  }
}

const choice = "rounded-[10px] border px-3.5 py-2 text-[14px] font-medium leading-[1.3] transition-colors";

/** Colours from the logo to press, or any other one */
function Colour({ value, put, label, help }: { value: string; put: (v: string) => void; label: React.ReactNode; help: React.ReactNode }) {
  const found = useDrawn()?.colours ?? [];
  const dot = "h-10 w-10 shrink-0 rounded-full border border-ink/20 outline outline-2 outline-offset-2";
  return (
    <fieldset><legend className="w-full">{label}</legend>
      <div className="flex flex-wrap items-center gap-3 py-0.5 pl-1">
        <button type="button" aria-pressed={!value} onClick={() => put("")} className={`${choice} ${value ? "border-ink/20 hover:border-gold" : "border-gold text-label"}`}>By itself{value ? "" : " ✓"}</button>
        {found.map((c) => <button key={c} type="button" aria-label={`Colour ${c}`} aria-pressed={value === c} onClick={() => put(c)} style={{ background: c }} className={`${dot} ${value === c ? "outline-gold" : "outline-transparent"}`} />)}
        <label title="Choose your own" className={`checks relative cursor-pointer overflow-hidden ${dot} ${value && !found.includes(value) ? "outline-gold" : "outline-transparent"}`} style={value ? { background: value } : undefined}>
          <span className={`absolute inset-0 flex items-center justify-center text-[17px] ${value ? "opacity-0" : ""}`}><LuPlus /></span>
          <input type="color" aria-label="Choose your own colour" value={value || "#12303f"} onChange={(e) => put(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        </label>
      </div>
      {help}
    </fieldset>
  );
}

type FileProps = Props & { label: React.ReactNode; help: React.ReactNode };

function FileField({ field: f, data, set, extra, label, help }: FileProps) {
  const [picking, setPicking] = useState(false);
  const url = text(data[f.name]);
  const focus = f.focus ? text(data[f.focus]) || "50% 50%" : "";
  const [x, y] = focus.split(" ");
  return (
    <div>
      {label}
      {url ? (
        <div className="checks relative w-fit max-w-full overflow-hidden rounded-[10px] border border-ink/10">
          {f.type === "video" ? (
            <video key={url} src={url} preload="none" muted loop playsInline controls className="block h-[170px] w-[300px] max-w-full" />
          ) : (
            <span
              className={`relative block ${f.focus ? "cursor-crosshair" : ""}`}
              onClick={(e) => { if (!f.focus) return; const r = e.currentTarget.getBoundingClientRect(); set({ [f.focus]: `${Math.round(((e.clientX - r.left) / r.width) * 100)}% ${Math.round(((e.clientY - r.top) / r.height) * 100)}%` }); }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src(url)} alt="" className={`block max-h-[260px] max-w-full ${url.endsWith(".svg") ? "min-h-[110px] p-4" : ""}`} />
              {f.focus && <span aria-hidden className="pointer-events-none absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_2px_#04202f]" style={{ left: x, top: y }} />}
            </span>
          )}
        </div>
      ) : null}
      {f.focus && url && <p className="mt-1.5 text-[13px] text-soft">Click the part of the picture that must stay in view when it is cropped.</p>}
      <div className={`flex gap-2 ${url ? "mt-2.5" : ""}`}>
        <button type="button" onClick={() => setPicking(true)} className={plain}>{f.type === "video" && <LuFilm />}{url ? "Change" : f.type === "video" ? "Choose a video" : "Choose a picture"}</button>
        {url && <button type="button" onClick={() => set({ [f.name]: "" })} className={plain}>Remove</button>}
      </div>
      {help}
      {picking && <Picker kind={f.type as "image" | "video"} canUpload={extra.canUpload} onClose={() => setPicking(false)} onPick={(m) => { set({ [f.name]: m.url, ...(f.focus ? { [f.focus]: "" } : {}) }); setPicking(false); }} />}
    </div>
  );
}

function Images({ field: f, data, set, extra, label, help }: FileProps) {
  const [picking, setPicking] = useState(false);
  const list = rows<string>(data[f.name]);
  const put = (v: string[]) => set({ [f.name]: v });
  const tool = "bg-black/70 p-1.5 text-[14px] text-white disabled:opacity-30";
  return (
    <div>
      {label}
      <ul className="flex flex-wrap gap-2.5">
        {list.map((url, i) => (
          <li key={i} className="checks relative h-[92px] w-[124px] overflow-hidden rounded-[9px] border border-ink/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src(url)} alt={`Picture ${i + 1}`} className="h-full w-full object-cover" />
            <span className="absolute inset-x-0 bottom-0 flex justify-between">
              <button type="button" aria-label={`Move picture ${i + 1} earlier`} disabled={i === 0} onClick={() => put(moved(list, i, i - 1))} className={`${tool} rounded-tr-[7px]`}><LuArrowUp className="-rotate-90" /></button>
              <button type="button" aria-label={`Remove picture ${i + 1}`} onClick={() => put(list.filter((_, k) => k !== i))} className={`${tool} rounded-t-[7px] hover:text-red-400`}><LuX /></button>
              <button type="button" aria-label={`Move picture ${i + 1} later`} disabled={i === list.length - 1} onClick={() => put(moved(list, i, i + 1))} className={`${tool} rounded-tl-[7px]`}><LuArrowUp className="rotate-90" /></button>
            </span>
          </li>
        ))}
        {list.length < (f.limit ?? 50) && <li><button type="button" onClick={() => setPicking(true)} aria-label="Add a picture" className="flex h-[92px] w-[124px] items-center justify-center rounded-[9px] border border-dashed border-ink/30 text-[22px] text-soft hover:border-gold hover:text-label"><LuPlus /></button></li>}
      </ul>
      {help}
      {picking && <Picker kind="image" canUpload={extra.canUpload} onClose={() => setPicking(false)} onPick={(m) => { put([...list, m.url]); setPicking(false); }} />}
    </div>
  );
}
