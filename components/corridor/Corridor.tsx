"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { ArrowUpRight, Footprints, LayoutGrid } from "lucide-react";
import CanvasBoundary from "@/components/CanvasBoundary";
import FilterTabs from "@/components/FilterTabs";
import CategorySwitch from "@/components/CategorySwitch";
import GalleryGrid from "@/components/GalleryGrid";
import {
  corridorMotion,
  MAX_EXHIBITS,
  walkLength,
  walkPose,
} from "@/lib/corridor";
import {
  categoryLabels,
  photoFilters,
  visibleItems,
  type Category,
} from "@/lib/gallery";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { usePortfolio, type ViewMode } from "@/lib/store";
import { useWebGL } from "@/lib/webgl";

const CorridorScene = dynamic(() => import("./CorridorScene"), { ssr: false });

const pad = (n: number) => String(n).padStart(2, "0");

/** Reduced motion only gets the grid: the walk is a scroll-driven camera move. */
const REDUCED = "(prefers-reduced-motion: reduce)";
/** Lighter 3D below desktop widths. */
const COMPACT = "(max-width: 1023px)";

function useMediaQuery(query: string): boolean | null {
  return useSyncExternalStore<boolean | null>(
    useCallback(
      (onChange) => {
        const mq = window.matchMedia(query);
        mq.addEventListener("change", onChange);
        return () => mq.removeEventListener("change", onChange);
      },
      [query],
    ),
    () => window.matchMedia(query).matches,
    () => null,
  );
}

/**
 * The homepage exhibition: a walk down a 3D museum corridor (scroll-driven,
 * pinned), with a HUD and a grid view. The grid is also what small screens,
 * reduced motion and browsers without WebGL get.
 *
 * It sits under the end of the hero's pin (see app/page.tsx), so the lens iris
 * opens straight onto the corridor entrance.
 */
export default function Corridor() {
  const wrapper = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const section = useRef<HTMLElement>(null);
  const depthText = useRef<HTMLSpanElement>(null);
  const meterFill = useRef<HTMLSpanElement>(null);
  const hint = useRef<HTMLDivElement>(null);

  const category = usePortfolio((s) => s.category);
  const filter = usePortfolio((s) => s.photoFilter);
  const setFilter = usePortfolio((s) => s.setPhotoFilter);
  const openLightbox = usePortfolio((s) => s.openLightbox);
  const heroCovering = usePortfolio((s) => s.heroCovering);
  const setCategory = usePortfolio((s) => s.setCategory);

  const exhibits = visibleItems(category, filter).slice(0, MAX_EXHIBITS);
  const count = exhibits.length;

  const webgl = useWebGL();
  const reduced = useMediaQuery(REDUCED);
  const compact = useMediaQuery(COMPACT) === true;
  const [failed, setFailed] = useState(false);
  // The visitor's own pick; until then everyone starts with the walk.
  const [choice, setChoice] = useState<ViewMode | null>(null);
  const canWalk = webgl === true && reduced === false && !failed;
  const wanted = choice ?? "corridor";
  // An empty exhibition (no photos added yet) shows the grid's empty state instead of a bare hall.
  const view = canWalk && wanted === "corridor" && count > 0 ? "walk" : "grid";

  // The hero adapts to the view (see DslrHero).
  useEffect(() => {
    usePortfolio.getState().setViewMode(view === "walk" ? "corridor" : "grid");
  }, [view]);

  const [station, setStation] = useState(-1);
  const stationRef = useRef(-1);
  const [inView, setInView] = useState(false);
  const [pinned, setPinned] = useState(false);

  // Scroll walks the visitor down the corridor.
  useGSAP(
    () => {
      if (view !== "walk" || count === 0) return;
      // In screen heights: the hero's lens iris is still opening over the first 0.34
      // (see the wrapper's margin), then 0.8 of a screen per stretch. The last stretch is
      // short and ends at the end wall exactly when the pin releases (see walkPose).
      const lead = 0.34;
      const walk = walkLength(count) * 0.8;

      const sync = () => {
        const p = corridorMotion.progress;
        const pose = walkPose(p, count);
        if (depthText.current)
          depthText.current.textContent = `${pose.depth.toFixed(1)}m`;
        if (meterFill.current)
          meterFill.current.style.transform = `scaleY(${p})`;
        if (hint.current)
          hint.current.style.opacity = String(
            1 - gsap.utils.clamp(0, 1, (p - 0.02) / 0.05),
          );
        if (pose.exhibit !== stationRef.current) {
          stationRef.current = pose.exhibit;
          setStation(pose.exhibit);
        }
      };

      // Phones: native momentum can fling through the whole hall in one swipe, which reads
      // as a jump. Settle each swipe on the nearest picture (in the swipe's direction).
      const total = lead + walk;
      // 0: leaving upwards into the hero. lead / total: the entrance with the lens fully open
      // (where switching exhibitions lands, so a snap must never pull it back to 0).
      const stations = [
        0,
        lead / total,
        ...Array.from({ length: count }, (_, i) => (lead + (walk * (i + 1.09)) / walkLength(count)) / total),
        1,
      ];
      const touch = window.matchMedia("(pointer: coarse)").matches;

      corridorMotion.progress = 0;
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: section.current,
          start: "top top",
          end: () => `+=${(lead + walk) * window.innerHeight}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
          snap: touch
            ? { snapTo: stations, directional: true, inertia: false, delay: 0.12, duration: { min: 0.25, max: 0.7 }, ease: "power2.inOut" }
            : undefined,
          // The pin starts as the lens iris opens, so from here on the corridor is on screen
          // (also after a jump, when the hero's own scroll callbacks may not have fired).
          onToggle: (self) => setPinned(self.isActive),
        },
        onUpdate: sync,
      });
      // Empty lead-in, then the walk itself.
      tl.to(corridorMotion, { progress: 1, duration: walk }, lead);
      sync();

      return () => {
        corridorMotion.progress = 0;
        stationRef.current = -1;
        setPinned(false);
      };
    },
    { dependencies: [view, count], revertOnUpdate: true },
  );

  // Render the 3D scene only while it can actually be seen.
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) =>
      setInView(entry.isIntersecting),
    );
    io.observe(el);
    return () => io.disconnect();
  }, [view]);

  // A new exhibition (category / filter) or view starts again at the entrance, if the visitor
  // was already inside. Runs after useGSAP has rebuilt the pin, so the layout is final.
  // Compared with the last exhibition seen, not "first run": Next keeps the homepage alive while
  // you visit another page and re-runs this effect on the way back, which must not jump.
  const shown = useRef<string | null>(null);
  useEffect(() => {
    const key = `${category}|${filter}|${view}`;
    const previous = shown.current;
    shown.current = key;
    if (previous === null || previous === key) return;
    const el = wrapper.current;
    const anchor = anchorRef.current;
    if (!el || !anchor || el.getBoundingClientRect().top >= 0) return;
    // Next frame: the new pin / grid is laid out; measure, then land at the entrance.
    const id = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      jumpTo(documentTop(anchor));
    });
    return () => cancelAnimationFrame(id);
  }, [category, filter, view]);

  const current = station >= 0 ? exhibits[station] : null;
  const other: Category =
    category === "photography" ? "wedding" : "photography";

  return (
    <div
      ref={wrapper}
      // Phones: the hero and the walk are 100lvh tall (the screen with the browser bars hidden),
      // so neither leaves an empty strip at the bottom while scrolling; the margins below keep
      // the iris and the corridor pin in step with the hero's pin (which is 100lvh + 170%).
      // Walk: tucks under the last 134svh of the hero's pin, so the lens iris opens onto the
      // corridor. Grid: a sheet that slides up over the pinned hero and covers it completely by
      // the time the pin ends, so the lens never shows over the masonry.
      className={
        view === "walk"
          ? "relative z-0 motion-safe:-mt-[calc(100lvh+34svh)]"
          : "relative z-20 bg-bg motion-safe:-mt-[100lvh] motion-safe:rounded-t-[2rem] motion-safe:shadow-[0_-24px_60px_rgb(0_0_0/0.28)]"
      }
    >
      {/* Anchor for "Scroll to enter the lens": where the exhibition is fully revealed. */}
      <span
        ref={anchorRef}
        id="exhibition"
        aria-hidden="true"
        className={`absolute top-0 ${view === "walk" ? "motion-safe:top-[34svh]" : ""}`}
      />

      {view === "walk" ? (
        // GSAP wraps the pinned section in a spacer; this plain div is what React removes,
        // so leaving the walk never asks React to detach a node GSAP has moved.
        <div>
          <section
            ref={section}
            aria-labelledby="exhibition-title"
            className="relative h-lvh w-full overflow-hidden bg-bg"
          >
            <div aria-hidden="true" className="absolute inset-0">
              <CanvasBoundary fallback={null} onError={() => setFailed(true)}>
                <CorridorScene
                  items={exhibits}
                  active={inView && (pinned || !heroCovering)}
                  compact={compact}
                />
              </CanvasBoundary>
            </div>

            {/* HUD: kept to the edges so it never covers a frame. Hidden until the lens opens:
                on phones the hero (svh tall) doesn't reach the bottom of the screen while the
                browser bars are hidden, and the HUD would peek out under the camera. */}
            <div
              // Sized to the visible screen (dvh follows the browser bars), so the bottom controls sit at
              // the bottom edge whether the bars show or not, with no empty band under them.
              className={`pointer-events-none absolute inset-x-0 top-0 h-dvh transition-opacity duration-500 ${
                pinned || !heroCovering ? "opacity-100" : "invisible opacity-0"
              }`}
            >
              {/* Title + filters */}
              <div className="absolute top-20 left-4 sm:top-24 sm:left-8">
                <p className="flex items-center gap-2 text-[10px] tracking-[0.24em] text-muted uppercase">
                  <span className="size-1.5 rounded-full bg-accent" />
                  The exhibition
                </p>
                <h2
                  id="exhibition-title"
                  className="mt-2 font-serif text-3xl leading-none sm:text-5xl"
                >
                  {categoryLabels[category]}
                </h2>
                {/* Below lg the gallery switch isn't in the navbar, so it sits here. */}
                <div className="pointer-events-auto mt-3 sm:mt-4 lg:hidden">
                  <CategorySwitch />
                </div>
                {category === "photography" && (
                  <FilterTabs
                    label="Filter photographs"
                    options={photoFilters}
                    value={filter}
                    onChange={setFilter}
                    size="sm"
                    className="pointer-events-auto mt-2.5 max-w-[calc(100vw-2rem)] sm:mt-5 sm:max-w-[70vw]"
                  />
                )}
              </div>

              {/* Depth meter: a slim rail on the far right edge. Phones skip it: there it sits over
                  the frames, and the caption already counts the pictures. */}
              <div className="absolute top-1/2 right-3 hidden -translate-y-1/2 flex-col sm:flex items-center gap-2.5 font-mono text-[9px] tracking-[0.18em] text-muted sm:right-4">
                <span className="[writing-mode:vertical-rl]">DEPTH</span>
                <span
                  ref={depthText}
                  className="text-[11px] tracking-[0.04em] text-fg tabular-nums [writing-mode:vertical-rl]"
                >
                  0.0m
                </span>
                <span
                  aria-hidden="true"
                  className="relative h-36 w-px bg-line sm:h-44"
                >
                  <span
                    ref={meterFill}
                    className="absolute inset-0 origin-top scale-y-0 bg-fg"
                  />
                  {Array.from({ length: count }, (_, i) => (
                    <span
                      key={i}
                      className={`absolute left-1/2 h-px -translate-x-1/2 transition-all duration-500 ${
                        i === station ? "w-2.5 bg-accent" : "w-1 bg-muted/60"
                      }`}
                      style={{ top: `${((i + 1) / (count + 0.55)) * 100}%` }}
                    />
                  ))}
                </span>
                <span className="text-fg tabular-nums [writing-mode:vertical-rl]">
                  {pad(Math.max(station + 1, 0))}
                  <span className="text-muted"> / {pad(count)}</span>
                </span>
              </div>

              {/* Current exhibit: also the keyboard way in (the canvas itself isn't focusable) */}
              <div
                aria-live="polite"
                className="absolute bottom-[4.75rem] left-4 max-w-[calc(100%-2rem)] sm:bottom-28 sm:left-8 lg:bottom-10 lg:max-w-sm"
              >
                {current ? (
                  <button
                    key={current.id}
                    type="button"
                    onClick={() => openLightbox(current.id)}
                    aria-label={`Inspect ${current.title}`}
                    className="caption-in group pointer-events-auto text-left"
                  >
                    <span className="block font-serif text-3xl leading-none">
                      {current.title}
                    </span>
                    <span className="mt-2 block font-mono text-[10px] tracking-[0.18em] text-muted uppercase">
                      {pad(station + 1)} / {current.title}
                      <span className="text-accent"> • </span>
                      <span className="underline-offset-4 group-hover:text-fg group-hover:underline">
                        Click frame to inspect
                      </span>
                    </span>
                  </button>
                ) : (
                  <p className="font-mono text-[10px] tracking-[0.18em] text-muted uppercase">
                    {pad(count)} works on the walls
                  </p>
                )}
              </div>

              {/* Bottom centre controls */}
              <div className="absolute inset-x-0 bottom-6 flex flex-col items-center gap-2.5 sm:bottom-10">
                <div
                  ref={hint}
                  className="flex items-center gap-2 rounded-full border border-line bg-bg/75 px-4 py-2 text-[10px] tracking-[0.2em] text-muted uppercase"
                >
                  <span className="relative flex size-1.5">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-70" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-accent" />
                  </span>
                  Scroll to walk • Click any frame
                </div>
                <button
                  type="button"
                  onClick={() => setChoice("grid")}
                  className="pointer-events-auto flex items-center gap-2 rounded-full border border-line bg-bg/80 px-4 py-2 font-mono text-[10px] tracking-[0.16em] uppercase transition-colors hover:bg-fg hover:text-bg"
                >
                  <LayoutGrid className="size-3.5" aria-hidden="true" />[ Switch
                  to grid view ]
                </button>
              </div>
            </div>
          </section>
        </div>
      ) : (
        <GalleryGrid
          actions={
            <>
              {/* On large screens the switch lives in the navbar. */}
              <div className="lg:hidden">
                <CategorySwitch />
              </div>
              {canWalk && count > 0 && (
                <button
                  type="button"
                  onClick={() => setChoice("corridor")}
                  className="flex items-center gap-2 rounded-full bg-fg px-4 py-2 text-[10px] tracking-[0.16em] text-bg uppercase transition-colors hover:bg-accent hover:text-white"
                >
                  <Footprints className="size-3.5" aria-hidden="true" />
                  Walk the gallery
                </button>
              )}
            </>
          }
        />
      )}

      {/* Bridge from the end of the exhibition into the footer */}
      <div className="relative bg-bg">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-6 border-t border-line px-4 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-14">
          <div>
            <p className="font-mono text-[10px] tracking-[0.22em] text-muted uppercase">
              End of the {categoryLabels[category].toLowerCase()} exhibition
            </p>
            <p className="mt-2 font-serif text-3xl leading-tight sm:text-4xl">
              Explore more, or make something together.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setCategory(other)}
              className="rounded-full border border-line px-5 py-2.5 text-[11px] tracking-[0.14em] uppercase transition-colors hover:border-fg"
            >
              Explore {categoryLabels[other]}
            </button>
            <Link
              href="/about"
              className="rounded-full border border-line px-5 py-2.5 text-[11px] tracking-[0.14em] uppercase transition-colors hover:border-fg"
            >
              About the artist
            </Link>
            <Link
              href="/contact"
              className="flex items-center gap-1.5 rounded-full bg-fg px-5 py-2.5 text-[11px] tracking-[0.14em] text-bg uppercase transition-colors hover:bg-accent hover:text-white"
            >
              Book a shoot
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Position in the page, from layout offsets: unaffected by scroll position or pinned (fixed) ancestors. */
function documentTop(el: HTMLElement) {
  let y = 0;
  for (
    let node: HTMLElement | null = el;
    node;
    node = node.offsetParent as HTMLElement | null
  )
    y += node.offsetTop;
  return y;
}

function jumpTo(y: number) {
  // Set the page directly first: Lenis skips a scrollTo whose target equals its cached one,
  // which can be stale after the pin spacer was rebuilt and the browser clamped the scroll.
  window.scrollTo(0, y);
  const { lenis } = usePortfolio.getState();
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(y, { immediate: true, force: true });
  }
}
