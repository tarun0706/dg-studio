"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";

/** Anything the brackets lock onto, like a camera's AF point finding a subject. */
const LOCK = 'a[href], button:not(:disabled), [role="button"], [role="radio"], label[for], select, summary';
/** Text fields keep the native I-beam; the brackets step aside. */
const TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]), textarea, [contenteditable="true"]';

const IDLE = 18; // bracket box size when free-floating, px
const PAD = 5; // gap between a locked element and its brackets, px

/**
 * Minimal autofocus cursor: four hairline corner brackets with a red AF dot.
 * Over anything clickable the brackets slide out and lock around it; over a
 * frame in the 3D corridor they tighten. Only on devices with a real mouse,
 * and never for people who asked for reduced motion.
 */
export default function FocusCursor() {
  const box = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    const b = box.current!;
    const d = dot.current!;
    const f = flash.current!;

    let px = -100;
    let py = -100;
    let seen = false; // pointer is inside the window
    let down = false;
    // Damped state
    const s = { x: px, y: py, w: IDLE, h: IDLE, o: 0, dot: 1 };
    let enabled = false;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = e.clientX;
      py = e.clientY;
      if (!seen) {
        seen = true;
        s.x = px;
        s.y = py;
      }
    };
    const onLeave = () => (seen = false);
    // Shutter release: a hairline ring flashes out from the click point.
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      down = true;
      f.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      f.classList.remove("is-firing");
      void f.offsetWidth; // restart the animation
      f.classList.add("is-firing");
    };
    const onUp = () => (down = false);

    const tick = (_t: number, dtMs: number) => {
      const k = 1 - Math.exp(-(Math.min(dtMs, 64) / 1000) * 22); // frame-rate independent damping
      let tx = px;
      let ty = py;
      let tw = IDLE;
      let th = IDLE;
      let to = seen ? 1 : 0;
      let tdot = 1;

      const hit = seen ? document.elementFromPoint(px, py) : null;
      const target = hit?.closest<HTMLElement>(LOCK);
      if (hit?.closest(TEXT)) {
        to = 0;
      } else if (target && target !== document.body) {
        const r = target.getBoundingClientRect();
        tx = r.left + r.width / 2;
        ty = r.top + r.height / 2;
        tw = r.width + PAD * 2;
        th = r.height + PAD * 2;
        tdot = 0;
      } else if (document.body.style.cursor === "pointer") {
        // Hovering a frame inside the 3D corridor
        tw = th = 30;
        tdot = 1.6;
      }
      if (down) {
        // Brackets snap shut a touch, like the shutter closing
        tw *= 0.82;
        th *= 0.82;
      }

      s.x += (tx - s.x) * k;
      s.y += (ty - s.y) * k;
      s.w += (tw - s.w) * k;
      s.h += (th - s.h) * k;
      s.o += (to - s.o) * k;
      s.dot += (tdot - s.dot) * k;

      b.style.transform = `translate3d(${s.x - s.w / 2}px, ${s.y - s.h / 2}px, 0)`;
      b.style.width = `${s.w}px`;
      b.style.height = `${s.h}px`;
      b.style.opacity = `${s.o}`;
      d.style.transform = `translate3d(${px - 2}px, ${py - 2}px, 0) scale(${s.dot})`;
      d.style.opacity = `${s.o * Math.min(1, s.dot)}`;
    };

    const enable = () => {
      if (enabled) return;
      enabled = true;
      root.classList.add("focus-cursor");
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown);
      window.addEventListener("pointerup", onUp);
      document.addEventListener("pointerleave", onLeave);
      gsap.ticker.add(tick);
    };
    const disable = () => {
      if (!enabled) return;
      enabled = false;
      seen = false;
      root.classList.remove("focus-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerleave", onLeave);
      gsap.ticker.remove(tick);
      b.style.opacity = d.style.opacity = "0";
    };
    const sync = () => (fine.matches && !reduced.matches ? enable() : disable());

    sync();
    fine.addEventListener("change", sync);
    reduced.addEventListener("change", sync);
    return () => {
      fine.removeEventListener("change", sync);
      reduced.removeEventListener("change", sync);
      disable();
    };
  }, []);

  return (
    <>
      <div ref={box} aria-hidden="true" className="focus-cursor-box">
        <i />
        <i />
        <i />
        <i />
      </div>
      <div ref={dot} aria-hidden="true" className="focus-cursor-dot" />
      <div ref={flash} aria-hidden="true" className="focus-cursor-flash" />
    </>
  );
}
