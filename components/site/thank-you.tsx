"use client";

import { useEffect, useRef } from "react";
import css from "./thank-you.module.css";

/** Amber brings the good news after a form was sent */
export default function ThankYou({ text, onClose }: { text: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} aria-labelledby="thanks" aria-describedby="thanks-text" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }} className={css.popup}>
      <div className={css.sky}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/amber/letter.svg" alt="Amber, the dog of the team, with your letter in her mouth" width={352} height={468} className={css.amber} />
      </div>
      <div className="px-6 pb-6 pt-5 md:px-10 md:pb-8 md:pt-6">
        <h2 id="thanks" className="text-[32px] font-bold leading-[1.15] tracking-[-0.03em] md:text-[40px]">Thank you!</h2>
        <p id="thanks-text" className="mt-2.5 text-balance text-[16px] leading-[1.5] text-soft md:text-[18px]">{text}</p>
        <button type="button" autoFocus onClick={() => ref.current?.close()} className="mt-6 h-12 w-full rounded-[10px] bg-gold text-[16px] font-medium text-navy hover:bg-[#e8b04a] md:mt-7">Close</button>
      </div>
    </dialog>
  );
}
