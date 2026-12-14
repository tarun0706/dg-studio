"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { audioReady, playFocusBeep, playFocusTick, playShutter, soundOn, wakeAudio } from "@/lib/shutter";
import { usePortfolio } from "@/lib/store";
import { useWebGL } from "@/lib/webgl";

const MIN_SHOW_MS = 1600; // long enough for the iris to open and focus to hunt once
const MAX_WAIT_MS = 8000; // never trap visitors on a slow device
const ACCENT = "#e8503f"; // the site's red-dot accent
const BLADES = 6;
const SQRT3 = Math.sqrt(3);

// Distance scale printed on the focus ring (metres), like a real lens barrel.
const SCALE = ["∞", "10", "5", "3", "2", "1.5", "1.2", "1", "0.8", "0.6", "0.45"];
const SCALE_STEP = 18; // degrees between marks
const LOCK_ROTATION = -4 * SCALE_STEP; // focus locks at 2 m, a portrait distance
// Where the focus ring wanders while "hunting" (offsets from the lock point).
const HUNT = [64, -38, 26, -16, 44, -24, 12, 52, -30, 18];

const pad3 = (n: number) => String(Math.round(n)).padStart(3, "0");

/** Size of the focus-ring box in px; the iris opening is a quarter of it. */
const ringSize = () => Math.min(Math.min(window.innerWidth, window.innerHeight) * 0.84, 520);
/** Apothem (centre to flat edge) of the hexagonal opening while loading. */
const loadingApothem = () => ((ringSize() / 4) * SQRT3) / 2;

/**
 * A lens being focused by hand: six aperture blades open onto the page, which
 * stays out of focus while the focus ring hunts back and forth. When the hero
 * camera and fonts are ready, focus locks (the page snaps sharp), the shutter
 * clicks and the blades open off-screen. Server-rendered so nothing flashes.
 */
/**
 * The loader plays once per visit; coming back to the homepage from another page skips it.
 * Checked live, not only at mount: Next keeps a visited page alive (hidden) and re-runs its
 * effects when you come back, with the refs from the first visit. Reading a mount-time ref
 * there replayed the loader's scroll lock and left the homepage unscrollable.
 */
type LoaderWindow = Window & { __dgLoaderPlayed?: boolean };
const hasPlayed = () => typeof window !== "undefined" && (window as LoaderWindow).__dgLoaderPlayed === true;
const markPlayed = () => {
  (window as LoaderWindow).__dgLoaderPlayed = true;
};

export default function PageLoader() {
  const skip = useRef(hasPlayed());
  const root = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const blur = useRef<HTMLDivElement>(null);
  const blades = useRef<SVGPathElement>(null);
  const edges = useRef<SVGPathElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const dial = useRef<SVGGElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  // Per-frame values live outside React: apothem (px), hunt offset (deg),
  // the softest blur we allow while hunting, and the loading counter.
  const iris = useRef({ d: 0, hunt: HUNT[0], floor: 2.5, count: 0 });
  const opening = useRef(false);
  /** Last scale tick under the index mark, so each one the ring passes clicks once. */
  const lastTick = useRef<number | null>(null);
  const soundHint = useRef<HTMLButtonElement>(null);
  const intro = useRef<gsap.core.Timeline | null>(null);

  const [gone, setGone] = useState(hasPlayed);
  const [fontsReady, setFontsReady] = useState(false);
  const [minElapsed, setMinElapsed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  const sceneReady = usePortfolio((s) => s.sceneReady);
  const webgl = useWebGL();
  const ready = minElapsed && fontsReady && (sceneReady || webgl === false || timedOut);

  // Draw blades, blade edges, the blurred opening and the focus dial from `iris`.
  const render = () => {
    const s = iris.current;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cx = w / 2;
    const cy = h / 2;
    const far = Math.hypot(w, h);
    const half = s.d / SQRT3; // half the length of one hexagon side

    let hex = "";
    let lines = "";
    const pts: string[] = [];
    for (let i = 0; i < BLADES; i++) {
      const a = (i * Math.PI * 2) / BLADES - Math.PI / 2;
      const nx = Math.cos(a);
      const ny = Math.sin(a);
      // Side midpoint, then walk along the side (tangent = normal rotated 90°).
      const mx = cx + nx * s.d;
      const my = cy + ny * s.d;
      const vx = mx + ny * half;
      const vy = my - nx * half;
      hex += `${i ? "L" : "M"}${vx.toFixed(1)} ${vy.toFixed(1)}`;
      pts.push(`${vx.toFixed(1)}px ${vy.toFixed(1)}px`);
      // Each blade's leading edge runs from one corner of the opening outward,
      // which gives the pinwheel look of a real iris.
      lines += `M${vx.toFixed(1)} ${vy.toFixed(1)}L${(vx - ny * far).toFixed(1)} ${(vy + nx * far).toFixed(1)}`;
    }

    blades.current?.setAttribute("d", `M0 0H${w}V${h}H0Z${hex}Z`);
    edges.current?.setAttribute("d", lines);

    if (blur.current) {
      const amount = Math.min(16, Math.abs(s.hunt) * 0.24) + s.floor;
      const filter = amount > 0.05 ? `blur(${amount.toFixed(2)}px)` : "none";
      blur.current.style.backdropFilter = filter;
      blur.current.style.setProperty("-webkit-backdrop-filter", filter);
      blur.current.style.clipPath = `polygon(${pts.join(",")})`;
    }
    dial.current?.setAttribute("transform", `rotate(${(LOCK_ROTATION + s.hunt).toFixed(2)})`);
    // The manual focus ring clicks through its detents (one per 6° tick) as it turns.
    const tick = Math.floor((LOCK_ROTATION + s.hunt) / 6);
    if (lastTick.current !== null && tick !== lastTick.current && audioReady()) playFocusTick(0.7 + Math.random() * 0.3);
    lastTick.current = tick;
    if (counter.current) counter.current.textContent = pad3(s.count);
  };

  // Start at the top with scrolling locked; open the iris and start hunting.
  useEffect(() => {
    if (skip.current || hasPlayed()) return;
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    document.documentElement.style.overflow = "hidden";
    usePortfolio.getState().lenis?.stop();

    document.fonts.ready.then(() => setFontsReady(true));
    const min = setTimeout(() => setMinElapsed(true), MIN_SHOW_MS);
    const max = setTimeout(() => setTimedOut(true), MAX_WAIT_MS);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const s = iris.current;

    // The SVG takes over from the server-rendered solid cover.
    render();
    if (cover.current) cover.current.style.display = "none";
    gsap.ticker.add(render);

    if (reduce) {
      Object.assign(s, { d: loadingApothem(), hunt: 0, floor: 0 });
    } else {
      intro.current = gsap
        .timeline()
        .to(s, { d: loadingApothem, duration: 0.9, ease: "power3.out", delay: 0.15 })
        .fromTo(ring.current, { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 0.8, ease: "power3.out" }, "<0.2")
        .to(s, { count: 90, duration: 2.8, ease: "power2.out" }, 0)
        // Focus hunting: the ring swings past the subject and back again.
        .to(s, { keyframes: HUNT.slice(1).concat(HUNT[0]).map((hunt) => ({ hunt })), duration: 6, ease: "sine.inOut", repeat: -1 }, 0.3);
    }

    const onResize = () => {
      if (!opening.current) s.d = loadingApothem();
    };
    window.addEventListener("resize", onResize);

    // Sound: try to start it straight away (allowed on some visits). Where the browser wants a
    // tap first, the first touch, click or key press during the loader starts it.
    const wakeEvents = ["pointerdown", "pointerup", "touchend", "keydown"] as const;
    const hideHint = () => gsap.to(soundHint.current, { autoAlpha: 0, duration: 0.3 });
    const onWake = () => {
      wakeAudio();
      // resume() settles a moment after the tap.
      setTimeout(() => {
        if (!audioReady()) return;
        hideHint();
        wakeEvents.forEach((e) => window.removeEventListener(e, onWake, true));
      }, 120);
    };
    if (wakeAudio()) hideHint();
    else {
      wakeEvents.forEach((e) => window.addEventListener(e, onWake, { capture: true, passive: true }));
      // The browser is holding sound back until a tap: say so (only if sound isn't muted).
      if (soundOn()) gsap.fromTo(soundHint.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, delay: 0.8 });
    }

    return () => {
      clearTimeout(min);
      clearTimeout(max);
      intro.current?.kill();
      gsap.ticker.remove(render);
      window.removeEventListener("resize", onResize);
      wakeEvents.forEach((e) => window.removeEventListener(e, onWake, true));
    };
  }, []);

  // Focus lock → shutter click → blades open onto the page.
  useEffect(() => {
    if (skip.current || hasPlayed() || !ready || !root.current) return;
    intro.current?.kill();
    opening.current = true;
    const s = iris.current;

    const finish = () => {
      markPlayed();
      gsap.ticker.remove(render);
      document.documentElement.style.overflow = "";
      usePortfolio.getState().lenis?.start();
      ScrollTrigger.refresh();
      setGone(true);
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      usePortfolio.getState().setLoaderDone();
      const t = gsap.to(root.current, { autoAlpha: 0, duration: 0.4, onComplete: finish });
      return () => {
        t.kill();
      };
    }

    const tl = gsap
      .timeline({ onComplete: finish })
      // Make sure the iris is at its loading size if the page was very fast.
      .to(s, { d: loadingApothem, duration: 0.4, ease: "power2.out" })
      .to(ring.current, { autoAlpha: 1, scale: 1, duration: 0.4 }, "<")
      // Turn the ring onto the subject: the page snaps into focus.
      .to(s, { hunt: 0, floor: 0, count: 100, duration: 0.7, ease: "power3.out" }, "<")
      .call(() => {
        if (label.current) label.current.textContent = "Focused";
        playFocusBeep();
      })
      .to([counter.current, ".ir-index"], { color: ACCENT, fill: ACCENT, duration: 0.2 }, "<")
      // Shutter click: the blades stop down for a beat…
      .to(s, { d: () => loadingApothem() * 0.8, duration: 0.12, ease: "power2.in" }, "+=0.3")
      .to(s, { d: loadingApothem, duration: 0.14, ease: "power2.out" })
      // …the flash fires, and the hero's intro starts underneath it…
      .call(() => {
        usePortfolio.getState().setLoaderDone();
        // Only if sound is already awake: a sleeping engine would hold the click and play it late.
        if (audioReady()) playShutter();
      })
      .fromTo(".ir-flash", { opacity: 0 }, { opacity: 0.85, duration: 0.06, ease: "power1.in" }, "<")
      .to(".ir-flash", { opacity: 0, duration: 0.9, ease: "power2.out" }, ">")
      // …then open all the way, past the corners of the screen.
      .to(s, { d: () => Math.hypot(window.innerWidth, window.innerHeight) / 2 + 40, duration: 1.15, ease: "expo.inOut" }, "<")
      .to(ring.current, { scale: 1.8, autoAlpha: 0, duration: 0.8, ease: "expo.in" }, "<")
      .to(".ir-hud", { autoAlpha: 0, y: 6, duration: 0.35, ease: "power2.in" }, "<");

    return () => {
      tl.kill();
    };
  }, [ready]);

  if (gone) return null;

  return (
    <div ref={root} className="page-loader fixed inset-0 z-[100]" role="status" aria-label="Loading">
      {/* What the visitor sees before JavaScript draws the blades */}
      <div ref={cover} className="absolute inset-0 bg-[var(--ir-bg)]" />

      {/* The page seen through the lens, out of focus until it is ready */}
      <div ref={blur} className="absolute inset-0" />

      <svg className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <radialGradient id="ir-metal" cx="50%" cy="50%" r="60%">
            <stop offset="0" style={{ stopColor: "var(--ir-m0)" }} />
            <stop offset="0.35" style={{ stopColor: "var(--ir-m1)" }} />
            <stop offset="1" style={{ stopColor: "var(--ir-m2)" }} />
          </radialGradient>
        </defs>
        <path ref={blades} fill="url(#ir-metal)" fillRule="evenodd" />
        <path ref={edges} fill="none" stroke="var(--ir-edge)" strokeWidth="1" />
      </svg>

      {/* Focus ring with a distance scale; it turns while focus hunts */}
      <div
        ref={ring}
        className="invisible absolute top-1/2 left-1/2 aspect-square w-[min(84vmin,520px)] -translate-1/2"
      >
        <svg viewBox="-100 -100 200 200" className="size-full overflow-visible font-mono" aria-hidden="true">
          <circle r="58" fill="none" stroke="var(--ir-line)" strokeWidth="0.5" />
          <g ref={dial} transform={`rotate(${LOCK_ROTATION + HUNT[0]})`}>
            {Array.from({ length: 60 }, (_, i) => (
              <line
                key={i}
                y1={-58}
                y2={i % 3 === 0 ? -64 : -61}
                stroke="var(--ir-tick)"
                strokeWidth="0.4"
                transform={`rotate(${i * 6})`}
              />
            ))}
            {SCALE.map((mark, i) => (
              <text
                key={mark}
                y={-70}
                fontSize="5.5"
                textAnchor="middle"
                fill="var(--ir-mark)"
                transform={`rotate(${i * SCALE_STEP})`}
              >
                {mark}
              </text>
            ))}
          </g>
          {/* Fixed index mark the scale turns against */}
          <path className="ir-index" d="M-2.4 -84 L2.4 -84 L0 -79.5 Z" fill="var(--ir-index)" />
          <text y={-88} fontSize="4.5" textAnchor="middle" fill="var(--ir-soft)" letterSpacing="1.2">
            MF
          </text>
        </svg>
      </div>

      {/* Readout under the lens */}
      <div className="ir-hud absolute top-[calc(50%+min(36vmin,224px))] left-1/2 -translate-x-1/2 text-center">
        <span ref={counter} className="block font-mono text-sm tracking-[0.3em]">
          000
        </span>
        <span ref={label} className="mt-2 block text-[10px] tracking-[0.3em] text-[var(--ir-soft)] uppercase">
          Focusing
        </span>
      </div>
      {/* Browsers keep sound off until a tap; this tells phone visitors how to hear the lens. */}
      <button
        ref={soundHint}
        type="button"
        data-no-shutter
        className="ir-hud invisible absolute bottom-6 left-6 flex items-center gap-2 font-mono text-[10px] tracking-[0.3em] text-[var(--ir-soft)] uppercase sm:bottom-8 sm:left-8"
      >
        <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3">
          <path d="M2 6h3l4-3v10l-4-3H2z" strokeLinejoin="round" />
          <path d="M11.5 5.5a3.5 3.5 0 0 1 0 5M13.5 3.5a6.3 6.3 0 0 1 0 9" strokeLinecap="round" />
        </svg>
        Tap for sound
      </button>
      <p className="ir-hud absolute top-6 left-6 font-serif text-2xl leading-none sm:top-8 sm:left-8">DG</p>
      <p className="ir-hud absolute right-6 bottom-6 text-[10px] tracking-[0.3em] text-[var(--ir-soft)] uppercase sm:right-8 sm:bottom-8">
        Photography &amp; Weddings
      </p>

      {/* Camera flash when the shutter fires */}
      <div className="ir-flash pointer-events-none absolute inset-0 bg-white opacity-0" />

      {/* Without JavaScript the loader would never leave, so hide it. */}
      <noscript>
        <style>{".page-loader{display:none}"}</style>
      </noscript>
    </div>
  );
}
