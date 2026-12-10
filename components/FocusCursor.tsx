"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";

/** Anything the brackets lock onto, like a camera's AF point finding a subject. */
const LOCK = 'a[href], button:not(:disabled), [role="button"], [role="radio"], label[for], select, summary';
/** Photographs: the brackets frame the picture itself, not the card around it. */
const PHOTO = 'img:not([aria-hidden="true"]), [data-cursor-lock]';
/** Text fields keep the native I-beam; the brackets step aside. */
const TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]), textarea, [contenteditable="true"]';

const IDLE = 18; // bracket box size when free-floating, px
const PAD = 5; // gap between a locked element and its brackets, px
const PHOTO_PAD = 8;
const MIN_PHOTO = 48; // ignore tiny images (icons, avatars)

/** The rectangle the photo actually paints (object-fit: contain letterboxes it). */
function photoRect(el: Element): DOMRect {
  const r = el.getBoundingClientRect();
  if (!(el instanceof HTMLImageElement) || !el.naturalWidth || getComputedStyle(el).objectFit !== "contain") return r;
  const scale = Math.min(r.width / el.naturalWidth, r.height / el.naturalHeight);
  const w = el.naturalWidth * scale;
  const h = el.naturalHeight * scale;
  return new DOMRect(r.left + (r.width - w) / 2, r.top + (r.height - h) / 2, w, h);
}

const inside = (r: DOMRect, x: number, y: number) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;

/**
 * Minimal autofocus cursor: four hairline corner brackets with a red AF dot.
 * Over a photograph or anything clickable the brackets glide out and lock
 * around it; over a frame in the 3D corridor they tighten; a press snaps them
 * shut and flashes a ring. Its parts live in the browser's top layer (popover)
 * so they stay above the lightbox and other modal dialogs. Only on devices with
 * a real mouse, and never for people who asked for reduced motion.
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
    const parts = [b, d, f];
    const canPopover = typeof b.showPopover === "function";

    /** (Re)enter the top layer last, so the cursor sits above a just-opened dialog. */
    const raise = () => {
      if (!canPopover) return;
      for (const p of parts) {
        try {
          if (p.matches(":popover-open")) p.hidePopover();
          p.showPopover();
        } catch {
          /* not connected yet */
        }
      }
    };
    const lower = () => {
      if (!canPopover) return;
      for (const p of parts) {
        try {
          if (p.matches(":popover-open")) p.hidePopover();
        } catch {
          /* already gone */
        }
      }
    };

    let px = -100;
    let py = -100;
    let seen = false; // pointer is inside the window
    let down = false;
    let dirty = true; // pointer moved or page scrolled: re-pick the target
    let target: Element | null = null;
    let targetKind: "photo" | "lock" | "text" | "none" = "none";
    let frame = 0;
    const s = { x: px, y: py, w: IDLE, h: IDLE, o: 0, dot: 1 }; // damped state
    let enabled = false;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = e.clientX;
      py = e.clientY;
      dirty = true;
      if (!seen) {
        seen = true;
        s.x = px;
        s.y = py;
      }
    };
    const onScroll = () => (dirty = true);
    const onLeave = () => (seen = false);
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      down = true;
      // Shutter release: a hairline ring flashes out from the click point.
      f.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      f.classList.remove("is-firing");
      void f.offsetWidth; // restart the animation
      f.classList.add("is-firing");
    };
    const onUp = () => (down = false);
    // A modal dialog (lightbox, certificate) just opened: climb back on top of it.
    const dialogs = new MutationObserver(raise);

    const pick = () => {
      const hit = seen ? document.elementFromPoint(px, py) : null;
      target = null;
      targetKind = "none";
      if (!hit) return;
      if (hit.closest(TEXT)) {
        targetKind = "text";
        return;
      }
      // The photo itself, or one under a pointer-events: none overlay (the lightbox image).
      let photo: Element | null = hit.closest(PHOTO);
      // (Only look inside small containers, never the whole page.)
      if (!photo && hit !== document.body && hit !== document.documentElement && hit.tagName !== "MAIN") {
        for (const img of hit.querySelectorAll(PHOTO)) {
          if (inside(photoRect(img), px, py)) {
            photo = img;
            break;
          }
        }
      }
      if (photo) {
        const r = photoRect(photo);
        if (r.width >= MIN_PHOTO && r.height >= MIN_PHOTO) {
          target = photo;
          targetKind = "photo";
          return;
        }
      }
      const lock = hit.closest<HTMLElement>(LOCK);
      if (lock && lock !== document.body) {
        target = lock;
        targetKind = "lock";
      }
    };

    const tick = (_t: number, dtMs: number) => {
      // Re-pick on movement / scroll, and every few frames for layout that moves by itself.
      if (dirty || ++frame % 8 === 0) {
        pick();
        dirty = false;
      }
      const k = 1 - Math.exp(-(Math.min(dtMs, 64) / 1000) * 20); // frame-rate independent damping
      let tx = px;
      let ty = py;
      let tw = IDLE;
      let th = IDLE;
      let to = seen ? 1 : 0;
      let tdot = 1;

      if (targetKind === "text") {
        to = 0;
      } else if (target && (targetKind === "photo" || targetKind === "lock")) {
        const r = targetKind === "photo" ? photoRect(target) : target.getBoundingClientRect();
        const pad = targetKind === "photo" ? PHOTO_PAD : PAD;
        tx = r.left + r.width / 2;
        ty = r.top + r.height / 2;
        tw = r.width + pad * 2;
        th = r.height + pad * 2;
        // On a photo the AF dot stays with the pointer; on a button it hides.
        tdot = targetKind === "photo" ? 1 : 0;
      } else if (document.body.style.cursor === "pointer") {
        // Hovering a frame inside the 3D corridor
        tw = th = 30;
        tdot = 1.6;
      }
      if (down) {
        // Brackets snap shut a touch, like the shutter closing
        tw *= 0.86;
        th *= 0.86;
      }

      const dx = tx - s.x;
      const dy = ty - s.y;
      const dw = tw - s.w;
      const dh = th - s.h;
      const dO = to - s.o;
      const dD = tdot - s.dot;
      // Settled and nothing to move: skip the style writes entirely.
      if (Math.abs(dx) + Math.abs(dy) + Math.abs(dw) + Math.abs(dh) < 0.05 && Math.abs(dO) + Math.abs(dD) < 0.002) return;
      s.x += dx * k;
      s.y += dy * k;
      s.w += dw * k;
      s.h += dh * k;
      s.o += dO * k;
      s.dot += dD * k;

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
      raise();
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      window.addEventListener("pointerup", onUp, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true, capture: true });
      document.addEventListener("pointerleave", onLeave);
      dialogs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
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
      window.removeEventListener("scroll", onScroll, { capture: true });
      document.removeEventListener("pointerleave", onLeave);
      dialogs.disconnect();
      gsap.ticker.remove(tick);
      b.style.opacity = d.style.opacity = "0";
      lower();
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
      <div ref={box} popover="manual" aria-hidden="true" className="focus-cursor-box">
        <i />
        <i />
        <i />
        <i />
      </div>
      <div ref={dot} popover="manual" aria-hidden="true" className="focus-cursor-dot" />
      <div ref={flash} popover="manual" aria-hidden="true" className="focus-cursor-flash" />
    </>
  );
}
