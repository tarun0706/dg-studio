"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { categoryLabels, galleries } from "@/lib/gallery";
import { scrollSteps, showcaseMotion, usePortfolio } from "@/lib/store";

const ShowcaseCanvas = dynamic(() => import("./ShowcaseCanvas"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center text-[11px] tracking-[0.2em] text-muted uppercase">
      Loading showcase
    </div>
  ),
});

export default function Showcase() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  const category = usePortfolio((s) => s.category);
  const activeIndex = usePortfolio((s) => s.activeIndex);
  const items = galleries[category];
  const active = items[activeIndex] ?? items[0];

  // Pin the stage and turn scroll progress into carousel rotation.
  useGSAP(
    () => {
      gsap.fromTo(
        ".showcase-progress",
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: section.current,
            start: "top top",
            end: () => `+=${window.innerHeight * 2}`,
            pin: true,
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              showcaseMotion.progress = self.progress;
            },
          },
        },
      );
    },
    { scope: section },
  );

  // Pause the render loop while the showcase is off-screen.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Pointer parallax + horizontal drag to rotate.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let dragging = false;
    let lastX = 0;

    const onMove = (e: PointerEvent) => {
      showcaseMotion.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      showcaseMotion.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
      if (!dragging) return;
      showcaseMotion.drag -= (e.clientX - lastX) * 0.004;
      lastX = e.clientX;
    };
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      // Snap to the nearest image.
      const n = galleries[usePortfolio.getState().category].length;
      const step = (Math.PI * 2) / n;
      const base = scrollSteps(showcaseMotion.progress, n) * step;
      const total = base + showcaseMotion.drag;
      showcaseMotion.drag = Math.round(total / step) * step - base;
    };

    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  // Gallery height changes on category switch, so recalculate trigger positions.
  useEffect(() => {
    ScrollTrigger.refresh();
  }, [category]);

  return (
    <section
      ref={section}
      aria-label={`${categoryLabels[category]} showcase`}
      className="relative h-svh w-full overflow-hidden"
    >
      <div ref={stage} className="absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing">
        <ShowcaseCanvas items={items} active={visible} />
      </div>

      {/* Caption */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto flex max-w-[1600px] items-end justify-between gap-6 px-4 pb-8 sm:px-8 sm:pb-10">
        <div key={`${category}-${activeIndex}`} className="caption-in">
          <p className="font-mono text-[11px] tracking-[0.2em] text-muted">
            {String(activeIndex + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
          </p>
          <h2 className="mt-2 font-serif text-4xl leading-none sm:text-6xl">{active.title}</h2>
          <p className="mt-2 text-xs tracking-[0.14em] text-muted uppercase">{active.meta}</p>
        </div>

        <div className="hidden w-56 shrink-0 sm:block">
          <p className="mb-3 text-right text-[11px] tracking-[0.2em] text-muted uppercase">Scroll or drag to explore</p>
          <div className="h-px w-full bg-line">
            <div className="showcase-progress h-px w-full origin-left bg-fg" />
          </div>
        </div>
      </div>
    </section>
  );
}
