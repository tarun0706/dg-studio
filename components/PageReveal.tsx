"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { gsap, ScrollTrigger } from "@/lib/gsap";

const EASE = "expo.out";

// The first page a visitor lands on has the shutter loader; only later pages fade in.
let landing: string | null = null;
let navigated = false;

/**
 * Quiet, gallery-paced entrances for every page:
 * - a soft fade of <main> on client-side navigation (opacity only: a transform
 *   on <main> would break the pinned hero and the corridor);
 * - [data-reveal]            blocks rise 24px and fade in as they scroll into view;
 * - [data-reveal="mask"]     headings wipe up from behind a mask;
 * - [data-reveal="photo"]    pictures open like a curtain while the image settles from 1.12x.
 * Everything is visible immediately for reduced motion, and nothing is hidden
 * before this script runs (no flash of missing content without JavaScript).
 * Rendered as the last child of each page's <main>: it hydrates with the page,
 * so its effect only touches the DOM after React has adopted it.
 */
export default function PageReveal() {
  const pathname = usePathname();

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const main = document.querySelector("main");
    if (landing === null) landing = pathname;
    else if (pathname !== landing) navigated = true;
    const isLanding = !navigated;
    const ctx = gsap.context(() => {
      if (reduced) return;

      // Page change (not the very first load, which has its own shutter loader).
      if (!isLanding && main) {
        gsap.fromTo(main, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.9, ease: "power2.out", clearProps: "opacity,visibility" });
      }

      const blocks = gsap.utils.toArray<HTMLElement>('[data-reveal=""], [data-reveal="up"]');
      const masks = gsap.utils.toArray<HTMLElement>('[data-reveal="mask"]');
      const photos = gsap.utils.toArray<HTMLElement>('[data-reveal="photo"]');

      gsap.set(blocks, { autoAlpha: 0, y: 24 });
      gsap.set(masks, { clipPath: "inset(0% 0% 100% 0%)", y: 30 });
      gsap.set(photos, { clipPath: "inset(100% 0% 0% 0%)" });
      photos.forEach((p) => {
        const img = p.querySelector("img");
        if (img) gsap.set(img, { scale: 1.12 });
      });

      ScrollTrigger.batch(blocks, {
        start: "top 90%",
        once: true,
        onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 1.1, ease: EASE, stagger: 0.08, delay: 0.1 }),
      });
      ScrollTrigger.batch(masks, {
        start: "top 92%",
        once: true,
        onEnter: (els) =>
          gsap.to(els, { clipPath: "inset(0% 0% 0% 0%)", y: 0, duration: 1.3, ease: EASE, stagger: 0.12, clearProps: "clipPath" }),
      });
      photos.forEach((p) =>
        ScrollTrigger.create({
          trigger: p,
          start: "top 88%",
          once: true,
          onEnter: () => {
            gsap.to(p, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "expo.inOut", clearProps: "clipPath" });
            const img = p.querySelector("img");
            if (img) gsap.to(img, { scale: 1, duration: 2, ease: EASE, clearProps: "transform" });
          },
        }),
      );
      ScrollTrigger.refresh();
    });
    return () => ctx.revert();
  }, [pathname]);

  return null;
}
