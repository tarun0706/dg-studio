"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { pointer } from "@/lib/motion";
import { usePortfolio } from "@/lib/store";

/**
 * Lenis smooth scrolling, driven by GSAP's ticker so ScrollTrigger and Lenis
 * share one animation loop. Also tracks the pointer for 3D parallax.
 */
export default function SmoothScroll() {
  const pathname = usePathname();

  // New route: start at the top, with nothing left locked by the previous page
  // (loader, lightbox), and let ScrollTrigger measure the new layout.
  useEffect(() => {
    const { lenis } = usePortfolio.getState();
    document.documentElement.style.overflow = "";
    lenis?.start();
    lenis?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  useEffect(() => {
    // Mobile browsers resize the viewport as the address bar shows / hides while scrolling;
    // re-measuring every pin then makes the page jump. Real resizes still refresh.
    ScrollTrigger.config({ ignoreMobileResize: true });

    const onPointer = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return () => window.removeEventListener("pointermove", onPointer);
    }

    const lenis = new Lenis({
      autoRaf: false,
      lerp: 0.08,
      smoothWheel: true,
      // Phones keep their own native touch scrolling: taking it over (syncTouch) broke
      // pull-to-refresh, flung the page back past the corridor into the hero, and made
      // the end of a pin feel stuck.
      syncTouch: false,
      // Scrollable panels (lightbox, certificate viewer, mobile menu) scroll natively.
      prevent: (node) => node.closest("dialog, [data-lenis-prevent]") !== null,
      anchors: true,
    });
    lenis.on("scroll", ScrollTrigger.update);
    usePortfolio.getState().setLenis(lenis);

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      window.removeEventListener("pointermove", onPointer);
      gsap.ticker.remove(tick);
      usePortfolio.getState().setLenis(null);
      lenis.destroy();
    };
  }, []);

  return null;
}
