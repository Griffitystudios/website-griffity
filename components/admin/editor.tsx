"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LuChevronLeft, LuEye } from "react-icons/lu";
import { deleteContent, hideContent, openVersion, saveContent, savePageContent } from "@/app/office/actions";
import type { Field, Level } from "@/lib/cms/schema";
import { Fields, type Data, type Extra } from "./fields";
import { ago, box, call, danger, gold, input, Message, plain, State } from "./ui";

type Version = { id: number; at: number; by: string };
type Props = {
  back: { href: string; label: string };
  heading: string;
  about?: string;
  fields: Field[];
  start: Data;
  level: Level;
  extra: Extra;
  versions: Version[];
  state: "draft" | "live" | "changed";
  review: boolean;
  seen: number;
  by: string;
  /** Page or item being edited */
  target: { page: string } | { collection: string; id: number | null; one: string; path?: string; slug: string; titleField: string; mine: boolean };
  /** Address for the preview; {slug} is filled in */
  preview: string;
  /** What just happened, after the first save of something new */
  done?: string;
};

const notes = (mode?: string, live = false) =>
  mode === "publish" ? "Published. It is on the website now." : mode === "review" ? "Sent. Someone who can publish will see it on their first page." : mode === "draft" ? (live ? "Draft saved. The website still shows the old version." : "Draft saved. It is not on the website yet.") : "";

// Row keys only help the screen, they are not content
const plainData = (data: Data) => JSON.stringify(data, (k, v) => (k === "__key" ? undefined : v));

export default function Editor(props: Props) {
  const { fields, level, extra, target } = props;
  const router = useRouter();
  const item = "collection" in target ? target : null;
  const [data, setData] = useState(props.start);
  const [saved, setSaved] = useState(() => plainData(props.start));
  const [slug, setSlug] = useState(item?.slug ?? "");
  const [now, setNow] = useState({ id: item?.id ?? null, slug: item?.slug ?? "", state: props.state, review: props.review, seen: props.seen, by: props.by });
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(props.done && notes(props.done) ? { text: notes(props.done) } : null);
  const [round, setRound] = useState(0); // starts the text editor again after an older version is opened
  const changed = plainData(data) !== saved || slug !== now.slug;
  const leaving = useRef(false);

  useEffect(() => {
    if (props.done) window.history.replaceState(null, "", window.location.pathname);
  }, [props.done]);

  useEffect(() => {
    if (!changed) return;
    const stay = (e: BeforeUnloadEvent) => { if (!leaving.current) e.preventDefault(); };
    // Links inside the panel do not reload the page, so ask here too
    const ask = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
      if (a && a.target !== "_blank" && !a.closest(".editor") && !confirm("Leave without saving your changes?")) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener("beforeunload", stay);
    document.addEventListener("click", ask, true);
    return () => { window.removeEventListener("beforeunload", stay); document.removeEventListener("click", ask, true); };
  }, [changed]);

  const save = async (mode: "draft" | "review" | "publish") => {
    setBusy(mode);
    setNote(null);
    const sent = plainData(data);
    const clean = JSON.parse(sent) as Data;
    if (item) {
      const r = await call(() => saveContent(item.collection, now.id, clean, slug, mode, now.seen));
      setBusy("");
      if (!r.ok) return setNote({ text: r.error, bad: true }), null;
      const v = r.value;
      setSaved(sent);
      setSlug(v.slug);
      setNow({ id: v.id, slug: v.slug, state: mode === "publish" ? "live" : v.live ? "changed" : "draft", review: v.review, seen: v.updatedAt, by: v.updatedBy });
      // The page gets its own address now, so Next.js opens the form again there
      if (now.id === null) {
        leaving.current = true;
        router.replace(`/office/website/${item.collection}/${v.id}?done=${mode}`);
        return v.slug;
      }
      setNote({ text: notes(mode, Boolean(v.live)) });
      router.refresh();
      return v.slug;
    }
    const r = await call(() => savePageContent((target as { page: string }).page, clean, mode, now.seen));
    setBusy("");
    if (!r.ok) return setNote({ text: r.error, bad: true }), null;
    setSaved(sent);
    setNow({ ...now, state: mode === "publish" ? "live" : "changed", review: r.value.review, seen: r.value.updatedAt, by: r.value.updatedBy });
    setNote({ text: notes(mode, true) });
    router.refresh();
    return "";
  };

  const preview = async () => {
    const tab = window.open("about:blank", "griffity-preview");
    const current = changed || now.id === null && item ? await save("draft") : now.slug;
    if (current === null) return tab?.close();
    const url = `/office/preview?to=${encodeURIComponent(props.preview.replace("{slug}", current))}`;
    if (tab) tab.location.href = url;
    else window.location.href = url;
  };
  const hide = async () => {
    if (!confirm("Take this off the website? It stays here as a draft.")) return;
    setBusy("hide");
    const r = await call(() => hideContent(item!.collection, now.id!));
    if (!r.ok) return setBusy(""), setNote({ text: r.error, bad: true });
    leaving.current = true;
    window.location.reload();
  };
  const remove = async () => {
    if (!confirm(`Delete this ${item!.one} for good? This cannot be undone.`)) return;
    setBusy("delete");
    const r = await call(() => deleteContent(item!.collection, now.id!));
    if (!r.ok) return setBusy(""), setNote({ text: r.error, bad: true });
    leaving.current = true;
    window.location.href = props.back.href;
  };
  const restore = async (v: Version) => {
    if (changed && !confirm("Your unsaved changes will be replaced. Go on?")) return;
    const r = await call(() => openVersion(item ? { collection: item.collection, id: now.id! } : (target as { page: string }), v.id));
    if (!r.ok) return setNote({ text: r.error, bad: true });
    setData(r.value as Data);
    setRound(round + 1);
    setNote({ text: `This is the version from ${new Date(v.at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}. Publish it to bring it back.` });
    window.scrollTo({ top: 0 });
  };

  const name = item ? String(data[item.titleField] || "") : props.heading;
  return (
    <form onSubmit={(e) => { e.preventDefault(); }} className="mx-auto max-w-[1180px] pb-28 xl:pb-10">
      <Link href={props.back.href} className="inline-flex items-center gap-1 text-[14px] text-soft hover:text-ink"><LuChevronLeft />{props.back.label}</Link>
      <h1 className="mt-2 text-[27px] font-bold leading-[1.2] tracking-[-0.02em] [overflow-wrap:anywhere] md:text-[34px]">{name || `New ${item?.one}`}</h1>
      {props.about && <p className="mt-1.5 text-[15px] text-soft">{props.about}</p>}
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1fr_290px]">
        <div key={round} className={`${box} min-w-0 p-4 md:p-7`}><Fields fields={fields} data={data} set={(changes) => setData((d) => ({ ...d, ...changes }))} extra={extra} /></div>
        <aside className="space-y-5 xl:sticky xl:top-6">
          <div className={`${box} space-y-3 p-4 max-xl:fixed max-xl:inset-x-0 max-xl:bottom-0 max-xl:z-20 max-xl:rounded-none max-xl:border-x-0 max-xl:border-b-0 max-xl:py-3 lg:max-xl:left-[256px]`}>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1"><State state={now.state} review={now.review} />{changed && <span className="text-[13px] text-label">Not saved yet</span>}</div>
            {note && <Message {...note} />}
            <div className="flex gap-2 xl:flex-col">
              {level >= 2 ? <button type="button" onClick={() => save("publish")} disabled={Boolean(busy) || (!changed && now.state === "live")} className={`${gold} max-xl:flex-1`}>{busy === "publish" ? "Publishing…" : "Publish"}</button> : <button type="button" onClick={() => save("review")} disabled={Boolean(busy) || (!changed && now.review)} className={`${gold} max-xl:flex-1`}>{busy === "review" ? "Sending…" : "Send for review"}</button>}
              <button type="button" onClick={() => save("draft")} disabled={Boolean(busy) || !changed} className={`${plain} max-xl:flex-1`}>{busy === "draft" ? "Saving…" : "Save draft"}</button>
              <button type="button" onClick={preview} disabled={Boolean(busy)} className={plain}><LuEye />Preview</button>
            </div>
          </div>
          {item?.path && (
            <div className={`${box} p-4`}>
              <label htmlFor="slug" className="text-[14px] font-medium">Address of the page</label>
              <input id="slug" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="made from the title" className={`${input} mt-2`} />
              <p className="mt-1.5 text-[13px] leading-[1.45] text-soft [overflow-wrap:anywhere]">griffitystudios.com{item.path}<span className="text-ink">{slug || "…"}</span>{now.state !== "draft" && slug !== now.slug && <span className="mt-1 block">Links to the old address will still work.</span>}</p>
            </div>
          )}
          {(now.id !== null || !item) && (
            <div className={`${box} p-4 text-[14px]`}>
              <p className="text-soft">Last changed by {now.by}</p>
              {props.versions.length > 0 && (
                <details className="mt-3">
                  <summary className="cursor-pointer font-medium">Older versions</summary>
                  <ul className="mt-2 max-h-[240px] space-y-0.5 overflow-y-auto">{props.versions.map((v) => <li key={v.id}><button type="button" onClick={() => restore(v)} className="w-full rounded-[8px] px-2 py-1.5 text-left hover:bg-ink/10"><span suppressHydrationWarning>{ago(v.at)}</span> <span className="text-soft">· {v.by}</span></button></li>)}</ul>
                </details>
              )}
              {item && (level >= 2 && now.state !== "draft" || level === 3 || (item.mine && now.state === "draft")) && (
                <div className="mt-4 flex flex-col gap-2 border-t border-ink/10 pt-4">
                  {level >= 2 && now.state !== "draft" && <button type="button" onClick={hide} disabled={Boolean(busy)} className={plain}>Take off the website</button>}
                  {(level === 3 || (item.mine && now.state === "draft")) && <button type="button" onClick={remove} disabled={Boolean(busy)} className={danger}>Delete</button>}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </form>
  );
}
