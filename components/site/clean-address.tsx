"use client";

import { useEffect } from "react";

/** Links such as "Contact us" move to a part of the homepage. Afterwards "#contact-us" is taken out of the address again. */
export default function CleanAddress() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const clean = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { if (location.hash && location.pathname === "/") history.replaceState(history.state, "", location.pathname + location.search); }, 1500);
    };
    clean();
    window.addEventListener("hashchange", clean);
    document.addEventListener("click", clean);
    return () => { clearTimeout(timer); window.removeEventListener("hashchange", clean); document.removeEventListener("click", clean); };
  }, []);
  return null;
}
