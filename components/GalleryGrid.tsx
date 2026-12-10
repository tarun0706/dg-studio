"use client";

import Image from "next/image";
import { useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import {
  categoryLabels,
  itemMeta,
  photoFilters,
  visibleItems,
  type GalleryItem,
  type PhotoItem,
} from "@/lib/gallery";
import { usePortfolio } from "@/lib/store";

const pad = (n: number) => String(n).padStart(2, "0");

function PhotoCard({ item, index, onOpen }: { item: PhotoItem; index: number; onOpen: () => void }) {
  return (
    <li className="card mb-6 break-inside-avoid">
      <button type="button" onClick={onOpen} className="group block w-full text-left" aria-label={`Open ${item.title}`}>
        <div className="overflow-hidden bg-surface">
          <Image
            src={item.src}
            alt={`${item.title}, ${item.genre.toLowerCase()} photograph`}
            width={item.width}
            height={item.height}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="h-auto w-full transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
          />
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-4 text-xs">
          <span>
            <span className="mr-3 font-mono text-muted">{pad(index + 1)}</span>
            {item.title}
          </span>
          <span className="text-muted">{itemMeta(item)}</span>
        </div>
      </button>
    </li>
  );
}

/** `actions`: controls shown in the heading row (gallery switch, view toggle). */
export default function GalleryGrid({ actions }: { actions?: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const category = usePortfolio((s) => s.category);
  const filter = usePortfolio((s) => s.photoFilter);
  const setFilter = usePortfolio((s) => s.setPhotoFilter);
  const openLightbox = usePortfolio((s) => s.openLightbox);
  const items: GalleryItem[] = visibleItems(category, filter);

  useGSAP(
    () => {
      gsap.set(".card", { opacity: 0, y: 48, scale: 0.97 });
      ScrollTrigger.batch(".card", {
        start: "top 92%",
        onEnter: (batch) =>
          gsap.to(batch, { opacity: 1, y: 0, scale: 1, duration: 1.1, ease: "expo.out", stagger: 0.08, overwrite: true }),
      });
      ScrollTrigger.refresh();
    },
    { scope: root, dependencies: [category, filter], revertOnUpdate: true },
  );

  return (
    <div id="gallery" ref={root} className="mx-auto max-w-[1600px] scroll-mt-24 px-4 py-24 sm:px-8 sm:py-32">
      <section id={category} aria-labelledby={`${category}-heading`}>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6 border-b border-line pb-6">
          <h2 id={`${category}-heading`} className="font-serif text-5xl leading-none sm:text-7xl">
            {categoryLabels[category]}
          </h2>
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <p className="font-mono text-[11px] tracking-[0.2em] text-muted">
              {pad(items.length)} {items.length === 1 ? "WORK" : "WORKS"}
            </p>
            {actions}
          </div>
        </div>

        {category === "photography" && (
          <div role="radiogroup" aria-label="Filter photographs" className="mb-10 flex flex-wrap gap-2">
            {photoFilters.map((f) => {
              const selected = f === filter;
              const count = visibleItems("photography", f).length;
              return (
                <button
                  key={f}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setFilter(f)}
                  className={`rounded-full border px-4 py-1.5 text-xs tracking-[0.1em] uppercase transition-colors ${
                    selected ? "border-fg bg-fg text-bg" : "border-line text-muted hover:border-fg hover:text-fg"
                  }`}
                >
                  {f} <span className="ml-1 font-mono opacity-60">{count}</span>
                </button>
              );
            })}
          </div>
        )}

        {items.length > 0 ? (
          <ul className="columns-1 gap-6 sm:columns-2 lg:columns-3">
            {items.map((item, i) => (
              <PhotoCard key={item.id} item={item} index={i} onOpen={() => openLightbox(item.id)} />
            ))}
          </ul>
        ) : (
          <p className="py-24 text-center font-serif text-3xl text-muted">New {categoryLabels[category].toLowerCase()} stories are on their way.</p>
        )}
      </section>
    </div>
  );
}
