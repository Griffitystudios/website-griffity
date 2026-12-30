"use client";

import { usePathname } from "next/navigation";
import { isWebsitePage } from "@/lib/maintenance";

/** On the website itself, only for super admins, while visitors see the maintenance page */
export default function ClosedBar() {
  const path = usePathname();
  if (!isWebsitePage(path)) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-[70] flex flex-wrap items-center justify-center gap-x-5 gap-y-1 bg-gold px-5 py-2.5 text-center text-[14px] font-medium text-navy">
      {path === "/maintenance" ? "This is what visitors see now." : "The website is closed. Only super admins see it."}
      <a href="/office/maintenance" className="font-semibold underline underline-offset-4">Open it again</a>
    </div>
  );
}
