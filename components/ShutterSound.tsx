"use client";

import { useEffect } from "react";
import { playShutter } from "@/lib/shutter";

const CLICKABLE = 'a[href], button:not(:disabled), [role="button"], [role="radio"], label[for], select, summary';

/** Plays the shutter sound whenever something clickable (or a 3D frame) is pressed. */
export default function ShutterSound() {
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const el = e.target as Element | null;
      if (el?.closest("[data-no-shutter]")) return;
      // A frame in the 3D corridor sets the body cursor while hovered.
      if (el?.closest(CLICKABLE) || document.body.style.cursor === "pointer") playShutter();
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
