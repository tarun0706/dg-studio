"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "@/lib/gsap";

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

      // An IntersectionObserver, not ScrollTrigger: it watches the real layout, so reveals can't be
      // stranded by stale trigger positions (pins, browser bars, a page revived on Back), which
      // left the footer and other blocks invisible on phones.
      const reveal = (el: HTMLElement) => {
        const kind = el.dataset.reveal;
        if (kind === "mask") {
          gsap.to(el, { clipPath: "inset(0% 0% 0% 0%)", y: 0, duration: 1.3, ease: EASE, clearProps: "clipPath" });
        } else if (kind === "photo") {
          gsap.to(el, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "expo.inOut", clearProps: "clipPath" });
          const img = el.querySelector("img");
          if (img) gsap.to(img, { scale: 1, duration: 2, ease: EASE, clearProps: "transform" });
        } else {
          gsap.to(el, { autoAlpha: 1, y: 0, duration: 1.1, ease: EASE, delay: 0.1 });
        }
      };
      const io = new IntersectionObserver(
        (entries) => {
          entries
            .filter((e) => e.isIntersecting)
            .forEach((e, i) => {
              io.unobserve(e.target);
              // A light stagger for blocks that arrive together.
              gsap.delayedCall(0.08 * i, () => reveal(e.target as HTMLElement));
            });
        },
        { rootMargin: "0px 0px -8% 0px" },
      );
      [...blocks, ...masks, ...photos].forEach((el) => io.observe(el));
      return () => io.disconnect();
    });
    return () => ctx.revert();
  }, [pathname]);

  return null;
}
