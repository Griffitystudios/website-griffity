"use client";

import { useEffect } from "react";

/** Asks once a minute if the website is open again, and then shows the page the visitor wanted */
export default function OpensAgain() {
  useEffect(() => {
    const timer = setInterval(async () => {
      if (document.hidden) return;
      const r = await fetch(location.href, { method: "HEAD", cache: "no-store" }).catch(() => null);
      if (r?.ok) location.reload();
    }, 60_000);
    return () => clearInterval(timer);
  }, []);
  return null;
}
