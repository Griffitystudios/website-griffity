"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "./icons";

export type Theme = "dark" | "light";
const EVENT = "griffity-theme";

const read = (): Theme => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

function subscribe(update: () => void) {
  window.addEventListener(EVENT, update);
  return () => window.removeEventListener(EVENT, update);
}

/** "dark" or "light". Null while the page is still being prepared on the server. */
export function useTheme(): Theme | null {
  return useSyncExternalStore<Theme | null>(subscribe, read, () => null);
}

function toggle() {
  const next: Theme = read() === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {
    // Private windows can refuse storage. The choice then lasts for this visit.
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Runs before the first paint, so the page never flashes in the wrong mode. */
export const themeScript = `try{if(localStorage.getItem("theme")==="light")document.documentElement.dataset.theme="light"}catch(e){}`;

export function ThemeToggle({ label = false, className = "" }: { label?: boolean; className?: string }) {
  return (
    <button type="button" onClick={toggle} aria-label="Switch between dark and light mode" className={`inline-flex items-center gap-3 ${className}`}>
      <span className="dark-only contents"><Sun />{label && "Light mode"}</span>
      <span className="light-only contents"><Moon />{label && "Dark mode"}</span>
    </button>
  );
}
