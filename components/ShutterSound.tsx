"use client";

import { useEffect } from "react";
import { playShutter } from "@/lib/shutter";

const CLICKABLE = 'a[href], button:not(:disabled), [role="button"], [role="radio"], label[for], select, summary';

/** Plays the shutter sound on every click or tap anywhere, and on Enter / Space on controls. */
export default function ShutterSound() {
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const el = e.target as Element | null;
      if (el?.closest("[data-no-shutter]")) return;
      // Every click anywhere on the page fires the shutter.
      playShutter();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const el = e.target as Element | null;
      if (el?.closest(CLICKABLE) && !el.closest("[data-no-shutter]")) playShutter();
    };
    document.addEventListener("pointerdown", onDown, { capture: true, passive: true });
    document.addEventListener("keydown", onKey, { capture: true });
    return () => {
      document.removeEventListener("pointerdown", onDown, { capture: true });
      document.removeEventListener("keydown", onKey, { capture: true });
    };
  }, []);
  return null;
}
