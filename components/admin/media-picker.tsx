"use client";

import { useEffect, useRef, useState } from "react";
import { LuFilm, LuTrash2, LuUpload } from "react-icons/lu";
import { deleteMedia, getMedia } from "@/app/office/actions";
import type { Media } from "@/lib/cms/media";
import { call, Dialog, gold, input, Message } from "./ui";

const MB = 1024 * 1024;

/** Phone photos are often 5 to 15 MB. Makes them smaller here, so the upload is quick. */
async function shrink(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type) || file.size < 1.5 * MB) return file;
  try {
    const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 2600 / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.9));
    return blob && blob.size < file.size ? new File([blob], file.name, { type: blob.type }) : file;
  } catch {
    return file;
  }
}

export async function upload(file: File): Promise<Media> {
  const body = new FormData();
  body.set("file", await shrink(file));
  const response = await fetch("/office/upload", { method: "POST", body }).catch(() => null);
  if (response?.status === 413) throw new Error(`“${file.name}” is too big. The most is 5 MB.`);
  const result = await response?.json().catch(() => null);
  if (!response?.ok || !result) throw new Error(result?.error ? `${file.name}: ${result.error}` : `“${file.name}” could not be uploaded. Check your internet and try again.`);
  return result;
}

type Props = { kind?: "image" | "video"; canUpload: boolean; canDelete?: boolean; onPick?: (media: Media) => void };

/** All files, with search and upload. Used in the picker and on the library page. */
export function Library({ kind, canUpload, canDelete, onPick }: Props) {
  const [files, setFiles] = useState<Media[] | null>(null);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const [shown, setShown] = useState(48);
  const chooser = useRef<HTMLInputElement>(null);

  useEffect(() => {
    call(getMedia).then((r) => (r.ok ? setFiles(r.value) : setError(r.error)));
  }, []);

  const add = async (list: FileList | null) => {
    const chosen = [...(list ?? [])];
    if (!chosen.length || busy) return;
    setError("");
    const problems: string[] = [];
    let last: Media | null = null;
    for (const [i, file] of chosen.entries()) {
      setBusy(chosen.length > 1 ? `Uploading ${i + 1} of ${chosen.length}…` : "Uploading…");
      try {
        last = await upload(file);
        const added = last;
        setFiles((all) => [added, ...(all ?? [])]);
      } catch (e) {
        problems.push((e as Error).message);
      }
    }
    setBusy("");
    setError(problems.join(" "));
    if (onPick && chosen.length === 1 && last && (!kind || last.kind === kind)) onPick(last);
  };
  const remove = async (m: Media) => {
    if (!confirm(`Delete “${m.name}” for good?`)) return;
    const r = await call(() => deleteMedia(m.url));
    if (r.ok) setFiles((all) => all!.filter((x) => x.url !== m.url));
    else setError(r.error);
  };
  const found = (files ?? []).filter((f) => (!kind || f.kind === kind) && f.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div onDragOver={(e) => { if (canUpload) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); if (canUpload) add(e.dataTransfer.files); }} className={over ? "rounded-[14px] outline-dashed outline-2 outline-offset-4 outline-gold" : ""}>
      <div className="flex flex-wrap items-center gap-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name" aria-label="Search files" className={`${input} max-w-[280px] flex-1`} />
        {canUpload && (
          <>
            <button type="button" onClick={() => chooser.current!.click()} disabled={Boolean(busy)} className={gold}><LuUpload />{busy || "Upload"}</button>
            <input ref={chooser} type="file" multiple hidden accept={kind === "video" ? "video/mp4" : kind === "image" ? "image/*" : "image/*,video/mp4"} onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
            <span className="text-[13px] text-soft">or drop files here</span>
          </>
        )}
      </div>
      {error && <div className="mt-3"><Message bad text={error} /></div>}
      {files && !found.length && <p className="py-12 text-center text-[15px] text-soft">{search ? "Nothing found." : "No files yet."}</p>}
      <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {found.slice(0, shown).map((m) => (
          <li key={m.url} className="group relative min-w-0">
            <button type="button" disabled={!onPick} onClick={() => onPick?.(m)} aria-label={onPick ? `Choose ${m.name}` : m.name} className={`checks block aspect-[4/3] w-full overflow-hidden rounded-[10px] border border-ink/10 ${onPick ? "hover:border-gold" : ""}`}>
              {m.kind === "video" ? <span className="flex h-full items-center justify-center text-[34px] text-soft"><LuFilm /></span> : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url.endsWith(".svg") ? m.url : `/_next/image?url=${encodeURIComponent(m.url)}&w=384&q=75`} alt="" loading="lazy" className={`h-full w-full ${m.url.endsWith(".svg") ? "object-contain p-4" : "object-cover"}`} />
              )}
            </button>
            <p className="mt-1.5 truncate text-[13px]" title={m.name}>{m.name}</p>
            <p className="text-[12px] text-soft">{m.width ? `${m.width} × ${m.height} · ` : ""}{m.size > MB ? `${(m.size / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(m.size / 1024))} KB`}</p>
            {canDelete && m.url.startsWith("/media/") && <button type="button" onClick={() => remove(m)} aria-label={`Delete ${m.name}`} className="absolute right-1.5 top-1.5 rounded-[8px] bg-black/70 p-2 text-white hover:text-red-400 md:opacity-0 md:focus:opacity-100 md:group-hover:opacity-100"><LuTrash2 /></button>}
          </li>
        ))}
      </ul>
      {found.length > shown && <div className="mt-6 text-center"><button type="button" onClick={() => setShown(shown + 48)} className="text-[14px] font-medium text-label hover:underline">Show more</button></div>}
    </div>
  );
}

export function Picker({ kind, canUpload, onPick, onClose }: { kind: "image" | "video"; canUpload: boolean; onPick: (m: Media) => void; onClose: () => void }) {
  return <Dialog wide title={kind === "video" ? "Choose a video" : "Choose a picture"} onClose={onClose}><Library kind={kind} canUpload={canUpload} onPick={onPick} /></Dialog>;
}
