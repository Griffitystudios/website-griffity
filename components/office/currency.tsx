"use client";

import { useEffect, useRef, useState } from "react";
import { findRate } from "@/app/office/actions";
import { call, input } from "@/components/admin/ui";
import { currencies } from "@/lib/office/currencies";
import { Label } from "./form";
import { day as dayText } from "./references";

/** The currency of an invoice or quotation. For anything but rupees, also what one is worth, so reports can add everything up. */
export default function Currency({ currency, setCurrency, rate, setRate, date }: { currency: string; setCurrency: (v: string) => void; rate: string; setRate: (v: string) => void; date: string }) {
  const [about, setAbout] = useState("");
  // Typed by hand: a new date does not change it any more
  const own = useRef(Boolean(rate));
  useEffect(() => {
    if (currency === "NPR" || !date || own.current) return;
    let old = false;
    setAbout("Looking up the rate…");
    call(() => findRate(currency, date)).then((r) => {
      if (old || own.current) return;
      const found = r.ok ? r.value : null;
      setRate(found ? String(found.rate) : "");
      setAbout(found ? `Nepal Rastra Bank, ${dayText(found.day)}. You can change it.` : "No rate found. Type it yourself.");
    });
    return () => { old = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currency, date]);
  return (
    <>
      <Label text="Currency"><select value={currency} onChange={(e) => { own.current = false; setRate(""); setAbout(""); setCurrency(e.target.value); }} className={input}>{currencies.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</select></Label>
      {currency === "NPR" ? <span className="hidden md:block" /> : <Label text={`1 ${currency} in Rs`} help={`${about} Only for your reports, not on the paper.`.trim()}><input required inputMode="decimal" value={rate} onChange={(e) => { own.current = true; setAbout(""); setRate(e.target.value); }} className={input} /></Label>}
    </>
  );
}
