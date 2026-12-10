"use client";

import { useEffect } from "react";
import { playShutter } from "@/lib/shutter";

/** Things that fire the shutter: controls, links and photographs (including the 3D walk). */
const SHUTTER =
  'a[href], button:not(:disabled), [role="button"], [role="radio"], [role="tab"], label[for], select, summary, img:not([aria-hidden="true"]), [data-cursor-lock], canvas';

/**
 * Plays the shutter sound when a button, link or photo is clicked or tapped.
 * Listens for `click`, not `pointerdown`: a touch that turns into a scroll never
 * becomes a click, so scrolling on a phone stays silent. Enter / Space on a
 * button also fire `click`, so keyboard users hear it too.
 */
export default function ShutterSound() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const el = e.target as Element | null;
      if (!el?.closest(SHUTTER) || el.closest("[data-no-shutter]")) return;
      playShutter();
    };
    document.addEventListener("click", onClick, { capture: true, passive: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}
