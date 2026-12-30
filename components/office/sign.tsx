"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { previewSignature, removeMySignature, saveMySignature, signThis, unsignThis } from "@/app/office/actions";
import { call, gold, Message, plain } from "@/components/admin/ui";
import type { SignedBy } from "@/lib/office/sign";
import { day } from "./references";

const link = "text-label underline underline-offset-4";

/** "Add my signature" in a form. Only for one's own. */
export function SignTick({ ready, checked, onChange }: { ready: boolean; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <div>
      <label className="flex items-center gap-3 text-[14px] font-medium"><input type="checkbox" checked={checked} disabled={!ready} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-gold" />Add my signature</label>
      <p className="mt-1.5 text-[13px] text-soft">{ready ? "Without it, the paper says that no signature is needed." : <>First add your signature under <Link href="/office/account" className={link}>My account</Link>.</>}</p>
    </div>
  );
}

/** On a paper that is already made: who signed it, or a button to sign */
export function SignLine({ id, signed, ready, open, bare }: { id: number; signed?: SignedBy; ready: boolean; /** Cancelled papers cannot be signed */ open: boolean; /** Without the words for "nobody signed" */ bare?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const press = async (work: () => ReturnType<typeof signThis>) => {
    setBusy(true); setError("");
    const r = await call(work);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.refresh();
  };
  if (!signed && !open) return null;
  return (
    <span className="block text-[13px] text-soft">
      {signed ? <>Signed by {signed.name}, {day(signed.day)}.{signed.mine && open && <> <button type="button" disabled={busy} onClick={() => press(() => unsignThis(id))} className="underline underline-offset-4 hover:text-label">Take it off</button></>}</>
        : <>{!bare && "Not signed. The PDF says that no signature is needed. "}{ready ? <button type="button" disabled={busy} onClick={() => press(() => signThis(id))} className={link}>Add my signature</button> : !bare && <Link href="/office/account" className={link}>Add your signature first</Link>}</>}
      {error && <span role="alert" className="block text-red-500">{error}</span>}
    </span>
  );
}

/** Phone photos are far bigger than a signature needs */
async function smaller(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const k = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * k)); canvas.height = Math.max(1, Math.round(image.naturalHeight * k));
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
    const made = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, file.type === "image/jpeg" ? "image/jpeg" : "image/png", 0.92));
    if (!made) throw new Error();
    return made;
  } finally { URL.revokeObjectURL(url); }
}

/** My account: one's own signature */
export function MySignature({ picture }: { picture: string }) {
  const router = useRouter();
  const choose = useRef<HTMLInputElement>(null);
  const file = useRef<Blob | null>(null);
  const [next, setNext] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const form = () => { const f = new FormData(); f.append("file", file.current!, "signature"); return f; };
  const pick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    setBusy(true); setError(""); setNext("");
    try { file.current = await smaller(chosen); } catch { setBusy(false); return setError("This picture could not be read. Use a PNG or JPG."); }
    const r = await call(() => previewSignature(form()));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setNext(r.value);
  };
  const run = async (work: () => ReturnType<typeof saveMySignature>) => {
    setBusy(true); setError("");
    const r = await call(work);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setNext(""); file.current = null;
    router.refresh();
  };
  const shown = next || picture;
  return (
    <div className="space-y-4">
      <p className="text-[14px] text-soft">For invoices, receipts and quotations that you want to sign. Use a PNG without a background, or a photo of your signature on white paper: the background is removed by itself. Nobody else can see it here or sign with it.</p>
      {shown && (
        // eslint-disable-next-line @next/next/no-img-element
        <div className="flex h-[130px] items-center justify-center rounded-[10px] border border-ink/15 bg-white p-5"><img src={shown} alt={next ? "How your new signature looks" : "Your signature"} className="max-h-full max-w-full" /></div>
      )}
      {next && <p className="text-[14px]">This is how it looks on paper. Is it good?</p>}
      {error && <Message bad text={error} />}
      <input ref={choose} type="file" accept="image/png,image/jpeg,image/webp" onChange={pick} className="hidden" aria-label="Picture of your signature" />
      <div className="flex flex-wrap gap-2.5">
        {next ? <><button type="button" disabled={busy} onClick={() => run(() => saveMySignature(form()))} className={gold}>{busy ? "Saving…" : "Save signature"}</button><button type="button" disabled={busy} onClick={() => choose.current?.click()} className={plain}>Choose another</button><button type="button" disabled={busy} onClick={() => setNext("")} className={plain}>Cancel</button></>
          : <><button type="button" disabled={busy} onClick={() => choose.current?.click()} className={picture ? plain : gold}>{busy ? "Please wait…" : picture ? "Change signature" : "Add signature"}</button>{picture && <button type="button" disabled={busy} onClick={() => confirm("Remove your signature? Papers you signed keep it.") && run(removeMySignature)} className={plain}>Remove</button>}</>}
      </div>
    </div>
  );
}
