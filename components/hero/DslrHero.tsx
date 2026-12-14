"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { ArrowDown } from "lucide-react";
import { gsap, useGSAP } from "@/lib/gsap";
import { heroMotion } from "@/lib/motion";
import { usePortfolio } from "@/lib/store";
import { useWebGL } from "@/lib/webgl";
import CanvasBoundary from "@/components/CanvasBoundary";

const DslrScene = dynamic(() => import("./DslrScene"), { ssr: false });

let headerIntroPlayed = false;
/** The hero intro (camera lit, headline set) plays once per visit. */
let introPlayed = false;

export default function DslrHero() {
  // Start fetching the camera model with the page, before the 3D code even loads.
  preload("/models/dslr.glb", { as: "fetch", crossOrigin: "anonymous" });
  const root = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [failed, setFailed] = useState(false);
  const webgl = useWebGL();
  const loaderDone = usePortfolio((s) => s.loaderDone);
  // In grid view the exhibition slides up over the hero as a sheet, so the lens never
  // opens a hole onto it (see Corridor).
  const irisOpens = usePortfolio((s) => s.viewMode) === "corridor";
  // Without WebGL the page still works: the type, scroll blur and lens reveal run on plain HTML.
  const show3D = webgl !== false && !failed;

  // Intro: starts with the loader's flash. The camera is lit out of the dark,
  // the headline sets letter by letter, then the navbar and labels arrive.
  useGSAP(
    () => {
      if (!loaderDone) return;
      // Once per visit. Next keeps the homepage alive while another page is open and re-runs
      // this on the way back; replaying the from() tweens then left the labels invisible.
      if (introPlayed || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        heroMotion.intro = 1;
        return;
      }
      const header = document.querySelector("[data-site-header]");
      const tl = gsap
        .timeline({ onComplete: () => void (introPlayed = true) })
        .fromTo(heroMotion, { intro: 0 }, { intro: 1, duration: 2.4, ease: "power2.inOut" }, 0)
        .from(".hero-char", { yPercent: 115, rotate: 8, duration: 1.2, ease: "expo.out", stagger: 0.06 }, 0.35)
        .from(
          ".hero-italic",
          { y: 40, opacity: 0, filter: "blur(12px)", duration: 1.3, ease: "power3.out", clearProps: "filter" },
          0.75,
        )
        .from(".hero-chrome", { opacity: 0, y: 12, duration: 1, ease: "power3.out", stagger: 0.08 }, 1.15);
      // The navbar is shared by every page, so it only drops in on the first visit.
      if (header && !headerIntroPlayed) {
        headerIntroPlayed = true;
        tl.from(header, { yPercent: -160, opacity: 0, duration: 1.1, ease: "expo.out", clearProps: "transform" }, 0.95);
      }
      return () => {
        heroMotion.intro = 1;
      };
    },
    { scope: root, dependencies: [loaderDone] },
  );

  // Scroll: turn the camera, blur the type, dive into the lens, open onto the gallery.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Once the iris has opened the hero is see-through: let clicks reach what's beneath.
        const passClicksThrough = (progress: number) => {
          if (root.current) root.current.style.pointerEvents = progress >= 0.8 ? "none" : "";
        };
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "+=170%",
            pin: true,
            scrub: 1,
            invalidateOnRefresh: true,
            // The corridor underneath only needs to render shortly before the lens opens onto it.
            onUpdate: (self) => {
              usePortfolio.getState().setHeroCovering(self.progress < 0.75);
              passClicksThrough(self.progress);
            },
            // A refresh re-pins the hero and restores its original inline styles, without an update.
            onRefresh: (self) => passClicksThrough(self.progress),
          },
        });
        usePortfolio.getState().setHeroCovering(true);

        tl.to(heroMotion, { progress: 1, duration: 1 }, 0)
          // Explicit start values: when the intro runs at the same moment (a visit that began on
          // another page), a plain .to() would record the intro's hidden state as its start.
          .fromTo(".hero-chrome", { opacity: 1, y: 0 }, { opacity: 0, y: -16, duration: 0.18, immediateRender: false }, 0)
          .to(".hero-type", { filter: "blur(18px)", opacity: 0, scale: 1.08, duration: 0.45, ease: "power2.in" }, 0.05)
          // Open a round hole through the hero so the corridor (stacked underneath) shows through the lens.
          .fromTo(
            root.current,
            { "--iris": "-1px" },
            {
              "--iris": () => `${Math.hypot(window.innerWidth, window.innerHeight) / 2 + 20}px`,
              duration: 0.2,
              ease: "power2.in",
            },
            0.8,
          );

        const el = root.current;
        return () => {
          heroMotion.progress = 0;
          if (el) el.style.pointerEvents = "";
          usePortfolio.getState().setHeroCovering(false);
        };
      });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        setReducedMotion(true);
        return () => setReducedMotion(false);
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  // Stop rendering the 3D scene once the hero has scrolled away.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // If the 3D scene can't run, don't keep the loader waiting for it.
  useEffect(() => {
    if (webgl === false || failed) usePortfolio.getState().setSceneReady(true);
  }, [webgl, failed]);

  return (
    <section
      ref={root}
      id="top"
      aria-labelledby="hero-title"
      className="pointer-events-auto relative z-10 h-svh w-full overflow-hidden motion-safe:h-lvh"
      style={
        {
          "--iris": "-1px",
          maskImage: irisOpens
            ? "radial-gradient(circle at 50% 50%, transparent var(--iris), #000 calc(var(--iris) + 1px))"
            : "none",
        } as React.CSSProperties
      }
    >
      <div className="hero-content absolute inset-0 bg-bg">
        {/* Soft studio spotlight behind the camera */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,var(--spot)_0%,transparent_60%)]"
        />

        {/* Editorial type behind the camera (real HTML for SEO and fast first paint) */}
        <div className="hero-type absolute inset-0 grid place-items-center px-4">
          <h1
            id="hero-title"
            className="text-center font-serif text-[clamp(3.6rem,min(15vw,19svh),15rem)] leading-[0.88] tracking-tight"
          >
            <span className="-mx-[0.1em] -mb-[0.18em] block overflow-hidden px-[0.1em] pb-[0.18em]">
              <span className="sr-only">Visual</span>
              <span aria-hidden="true" className="block">
                {"Visual".split("").map((char, i) => (
                  <span key={i} className="hero-char inline-block origin-bottom-left">
                    {char}
                  </span>
                ))}
              </span>
            </span>
            {/* Gap where the camera floats */}
            {show3D && <span aria-hidden="true" className="block h-[30svh] sm:h-[34svh]" />}
            <span className="-mx-[0.1em] -mb-[0.18em] block overflow-hidden px-[0.1em] pb-[0.18em]">
              <span className="hero-italic block text-muted italic">Storyteller</span>
            </span>
            <span className="sr-only">— DG Studio, wedding and portrait photographer in Surat</span>
          </h1>
        </div>

        {/* 3D camera */}
        {webgl && !failed && (
          <div className="pointer-events-none absolute inset-0">
            <CanvasBoundary fallback={null} onError={() => setFailed(true)}>
              <DslrScene active={visible} reducedMotion={reducedMotion} />
            </CanvasBoundary>
          </div>
        )}

        {/* Corner labels */}
        <div className="pointer-events-none absolute inset-x-0 top-0 mx-auto flex max-w-[1600px] justify-between px-4 pt-24 text-[11px] tracking-[0.2em] text-muted uppercase sm:px-8">
          <p className="hero-chrome">DG Studio</p>
          <p className="hero-chrome text-right">Photographer · Surat</p>
        </div>
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-[1600px] flex-col items-start gap-4 px-4 pb-8 motion-safe:bottom-[calc(100lvh-100dvh)] sm:flex-row sm:items-end sm:justify-between sm:gap-6 sm:px-8 sm:pb-10">
          <p className="hero-chrome hidden max-w-xs text-sm leading-relaxed text-muted sm:block">
            Editorial, portrait, street and wedding photography — quiet, honest, made to last.
          </p>
          <a href="#exhibition" className="hero-chrome flex shrink-0 items-center gap-2 text-[11px] tracking-[0.2em] uppercase">
            {/* Red "recording" dot */}
            <span aria-hidden="true" className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-75 motion-reduce:animate-none" />
              <span className="relative inline-flex size-1.5 rounded-full bg-accent" />
            </span>
            Scroll to enter the lens
            <ArrowDown className="size-3.5 animate-bounce motion-reduce:animate-none" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
