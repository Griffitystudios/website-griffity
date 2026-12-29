"use client";

import { gold, plain } from "@/components/admin/styles";

export default function Print({ pdf }: { pdf: string }) {
  return <span className="flex flex-wrap gap-2.5"><a href={pdf} className={gold}>PDF</a><button type="button" onClick={() => window.print()} className={plain}>Print</button></span>;
}
