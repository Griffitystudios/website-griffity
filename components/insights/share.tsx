"use client";

import { useState } from "react";

export default function Share({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const links = [
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    ["WhatsApp", `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`],
  ];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4 text-[15px] font-medium md:mt-8 md:block md:space-y-2 md:border-0 md:pt-0 xl:text-[16px]">
      <p className="text-[14px] font-semibold text-label">SHARE</p>
      {links.map(([name, href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="block hover:text-label">{name}</a>)}
      <button type="button" onClick={copy} className="block hover:text-label">{copied ? "Copied" : "Copy link"}</button>
    </div>
  );
}
