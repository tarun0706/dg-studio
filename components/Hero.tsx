"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

const lines = ["Light, held still.", "Color, set free."];

export default function Hero() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.from(".hero-line", { yPercent: 110, duration: 1.4, ease: "expo.out", stagger: 0.12, delay: 0.15 });
      gsap.from(".hero-fade", { opacity: 0, y: 12, duration: 1.2, ease: "power3.out", stagger: 0.1, delay: 0.5 });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="top" className="mx-auto max-w-[1600px] px-4 pt-32 pb-16 sm:px-8 sm:pt-40 sm:pb-24">
      <p className="hero-fade mb-8 text-[11px] tracking-[0.2em] text-muted uppercase">Selected work — 2022 – 2026</p>
      <h1 className="font-serif text-[clamp(3rem,11vw,10rem)] leading-[0.95] tracking-tight">
        {lines.map((line, i) => (
          <span key={line} className="-mb-[0.12em] block overflow-hidden pb-[0.12em]">
            <span className={`hero-line block ${i === 1 ? "text-muted italic" : ""}`}>{line}</span>
          </span>
        ))}
      </h1>
      <div className="mt-10 grid gap-6 border-t border-line pt-6 sm:grid-cols-[1fr_auto] sm:items-end">
        <p className="hero-fade max-w-md text-sm leading-relaxed text-muted">
          A portfolio of photography and original artwork. Switch between the two collections above, then scroll to
          walk through the work.
        </p>
        <a
          href="#gallery"
          className="hero-fade text-xs tracking-[0.14em] uppercase underline decoration-line underline-offset-8 transition-colors hover:decoration-fg"
        >
          View the index ↓
        </a>
      </div>
    </section>
  );
}
