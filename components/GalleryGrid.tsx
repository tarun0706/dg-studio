"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { categoryLabels, galleries } from "@/lib/gallery";
import { usePortfolio } from "@/lib/store";

export default function GalleryGrid() {
  const root = useRef<HTMLDivElement>(null);
  const category = usePortfolio((s) => s.category);
  const items = galleries[category];

  useGSAP(
    () => {
      gsap.set(".card", { opacity: 0, y: 48 });
      ScrollTrigger.batch(".card", {
        start: "top 92%",
        onEnter: (batch) =>
          gsap.to(batch, { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", stagger: 0.08, overwrite: true }),
      });
      ScrollTrigger.refresh();
    },
    { scope: root, dependencies: [category], revertOnUpdate: true },
  );

  return (
    <div id="gallery" ref={root} className="mx-auto max-w-[1600px] scroll-mt-20 px-4 py-24 sm:px-8 sm:py-32">
      {/* Each collection gets its own labelled section. */}
      <section id={category} aria-labelledby={`${category}-heading`}>
        <div className="mb-12 flex items-end justify-between gap-6 border-b border-line pb-6">
          <h2 id={`${category}-heading`} className="font-serif text-5xl leading-none sm:text-7xl">
            {categoryLabels[category]}
          </h2>
          <p className="font-mono text-[11px] tracking-[0.2em] text-muted">{String(items.length).padStart(2, "0")} WORKS</p>
        </div>

        <ul className="columns-1 gap-6 sm:columns-2 lg:columns-3">
          {items.map((item, i) => (
            <li key={item.id} className="card mb-6 break-inside-avoid">
              <figure className="group">
                <div className="overflow-hidden bg-surface">
                  <Image
                    src={item.src}
                    alt={`${item.title}, ${item.meta}`}
                    width={item.width}
                    height={item.height}
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    unoptimized={item.src.endsWith(".svg")}
                    className="h-auto w-full transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                  />
                </div>
                <figcaption className="mt-3 flex items-baseline justify-between gap-4 text-xs">
                  <span>
                    <span className="mr-3 font-mono text-muted">{String(i + 1).padStart(2, "0")}</span>
                    {item.title}
                  </span>
                  <span className="text-muted">{item.meta}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
