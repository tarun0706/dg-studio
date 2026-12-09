"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { galleries, itemStory, visibleItems, type GalleryItem } from "@/lib/gallery";
import { inquiryHref } from "@/lib/site";
import { usePortfolio } from "@/lib/store";

const pad = (n: number) => String(n).padStart(2, "0");

function details(item: GalleryItem): [string, string][] {
  const rows: [string, string | number | undefined][] =
    item.kind === "photo"
      ? [
          ["Camera", item.camera],
          ["Lens", item.lens],
          ["Exposure", item.settings],
          ["Location", item.location],
          ["Genre", item.genre],
          ["Year", item.year],
        ]
      : [
          ["Medium", item.medium],
          ["Dimensions", item.dimensions],
          ["Edition", item.edition],
          ["Year", item.year],
        ];
  // Details that haven't been filled in yet are left out.
  return rows.filter((r): r is [string, string | number] => r[1] !== undefined && r[1] !== "").map(([k, v]) => [k, String(v)]);
}

const iconButton =
  "grid size-10 place-items-center rounded-full border border-line bg-bg/60 backdrop-blur transition-colors duration-300 hover:bg-fg hover:text-bg";

/**
 * Full-screen viewer built on the native <dialog> (focus trap, Esc and focus
 * return come built in): the uncropped image on the left, a glass sidebar with
 * the story, specs and a print inquiry link on the right.
 */
export default function Lightbox() {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = usePortfolio((s) => s.lightboxId);
  const category = usePortfolio((s) => s.category);
  const filter = usePortfolio((s) => s.photoFilter);
  const open = usePortfolio((s) => s.openLightbox);
  const close = usePortfolio((s) => s.closeLightbox);

  // Step through what the grid shows; fall back to the whole collection
  // (e.g. when opened from the reel with a filter active).
  const filtered = visibleItems(category, filter);
  const list = filtered.some((i) => i.id === id) ? filtered : galleries[category];
  const index = list.findIndex((i) => i.id === id);
  const item = index >= 0 ? list[index] : null;

  const step = (dir: 1 | -1) => {
    if (index < 0) return;
    open(list[(index + dir + list.length) % list.length].id);
  };

  // The store is the source of truth: open/close the dialog and lock/unlock
  // page scrolling whenever the selected item changes.
  const isOpen = item !== null;
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const { lenis } = usePortfolio.getState();
    if (isOpen) {
      if (!d.open) d.showModal();
      lenis?.stop();
      document.documentElement.style.overflow = "hidden";
    } else {
      if (d.open) d.close();
      lenis?.start();
      document.documentElement.style.overflow = "";
    }
  }, [isOpen]);

  // Leaving the page (e.g. the inquiry link) must not leave the dialog or scroll lock behind.
  useEffect(() => () => usePortfolio.getState().closeLightbox(), []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      step(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(-1);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-label={item ? `${item.title} — details` : "Image viewer"}
      onKeyDown={onKeyDown}
      // Esc (native "cancel") and any other native close route back to the store.
      onClose={close}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-bg/90 p-0 text-fg backdrop-blur-2xl backdrop:bg-black/60 open:flex open:flex-col md:open:flex-row"
    >
      {item && (
        <>
          {/* Image, uncropped. Clicking the empty space around it closes the viewer. */}
          <div
            className="relative min-h-[50svh] flex-1"
            onClick={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            <div className="pointer-events-none absolute inset-4 sm:inset-10 md:inset-14">
              <Image
                key={item.id}
                src={item.src}
                alt={item.kind === "photo" ? `${item.title}, ${item.genre.toLowerCase()} photograph` : `${item.title}, ${item.medium}`}
                fill
                sizes="(min-width: 768px) 70vw, 100vw"
                unoptimized={item.src.endsWith(".svg")}
                className="caption-in object-contain drop-shadow-[0_30px_60px_rgb(0_0_0/0.35)]"
              />
            </div>
            <button type="button" onClick={() => step(-1)} aria-label="Previous" className={`${iconButton} absolute top-1/2 left-4 -translate-y-1/2 sm:left-6`}>
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Next" className={`${iconButton} absolute top-1/2 right-4 -translate-y-1/2 sm:right-6`}>
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>

          {/* Glass sidebar */}
          <aside className="flex max-h-[50svh] shrink-0 flex-col overflow-y-auto border-t border-line bg-surface/50 backdrop-blur-2xl md:max-h-none md:w-[24rem] md:border-t-0 md:border-l xl:w-[27rem]">
            <div className="flex items-center justify-between px-6 pt-5 sm:px-8 md:pt-8">
              <p className="font-mono text-[11px] tracking-[0.2em] text-muted">
                {pad(index + 1)} / {pad(list.length)}
              </p>
              <button type="button" onClick={close} aria-label="Close viewer" autoFocus className={iconButton}>
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div key={`${item.id}-info`} className="caption-in flex flex-1 flex-col px-6 pt-6 pb-6 sm:px-8 md:pt-12 md:pb-8">
              <p className="flex items-center gap-2 text-[10px] tracking-[0.22em] text-muted uppercase">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
                {item.kind === "photo" ? "Photography" : "Artwork"}
              </p>
              <h2 className="mt-4 font-serif text-4xl leading-[0.95] sm:text-5xl">{item.title}</h2>
              <p className="mt-5 text-sm leading-relaxed text-muted">{itemStory(item)}</p>

              <dl className="mt-8 border-t border-line text-xs">
                {details(item).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-6 border-b border-line py-3">
                    <dt className="tracking-[0.16em] text-muted uppercase">{k}</dt>
                    <dd className="text-right">{v}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-auto pt-8">
                <Link
                  href={inquiryHref("Print Inquiry", item.title)}
                  onClick={close}
                  className="flex items-center justify-center gap-2 rounded-full bg-fg px-5 py-3.5 text-xs tracking-[0.12em] text-bg uppercase transition-colors duration-300 hover:bg-accent hover:text-white"
                >
                  Inquire About Print
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
                <p className="mt-3 hidden text-center text-[11px] text-muted md:block">← → to browse · Esc to close</p>
              </div>
            </div>
          </aside>
        </>
      )}
    </dialog>
  );
}
