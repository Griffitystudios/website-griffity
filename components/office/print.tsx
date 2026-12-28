"use client";

import { gold } from "@/components/admin/styles";

export default function Print() {
  return <button type="button" onClick={() => window.print()} className={gold}>Print or save as PDF</button>;
}
