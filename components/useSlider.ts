"use client";

import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";

/**
 * Slides an indicator element onto whichever child of `track` carries
 * data-active="true". Works for wrapping rows too (it follows offsetTop).
 * "pill" covers the active item; "dot" sits centred just below it.
 * The first placement is instant; every later change glides (GSAP, so the
 * glide survives the scroll jump and re-measure a filter change triggers).
 */
export function useSlider<T extends HTMLElement, I extends HTMLElement>(activeKey: string, mode: "pill" | "dot" = "pill") {
  const track = useRef<T>(null);
  const indicator = useRef<I>(null);
  const placed = useRef(false);

  useLayoutEffect(() => {
    const t = track.current;
    const ind = indicator.current;
    if (!t || !ind) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const place = (animate: boolean) => {
      const a = t.querySelector<HTMLElement>('[data-active="true"]');
      if (!a) {
        gsap.to(ind, { autoAlpha: 0, duration: 0.2 });
        return;
      }
      const vars: gsap.TweenVars =
        mode === "pill"
          ? { x: a.offsetLeft, y: a.offsetTop, width: a.offsetWidth, height: a.offsetHeight }
          : { x: a.offsetLeft + a.offsetWidth / 2 - ind.offsetWidth / 2, y: a.offsetTop + a.offsetHeight + 4 };
      if (animate && !reduced) {
        gsap.to(ind, { ...vars, autoAlpha: 1, duration: 0.55, ease: "expo.out", overwrite: true });
      } else {
        gsap.set(ind, { ...vars, autoAlpha: 1, overwrite: true });
      }
    };

    place(placed.current);
    placed.current = true;
    // Font loading / resizes: snap to the new layout, unless a glide is under way
    // (a filter change re-lays the row out mid-glide); then retarget it.
    const ro = new ResizeObserver(() => place(gsap.isTweening(ind)));
    ro.observe(t);
    return () => ro.disconnect();
  }, [activeKey, mode]);

  return { track, indicator };
}
