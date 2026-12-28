"use client";

import { useState } from "react";
import { gold, plain } from "@/components/admin/styles";

export default function Copy({ text, label = "Copy", main }: { text: string; label?: string; main?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={main ? gold : plain} onClick={async () => {
      await navigator.clipboard.writeText(text).catch(() => prompt("Copy this:", text));
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    }}>{done ? "Copied" : label}</button>
  );
}
