"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Certificate } from "@/data/certificates";
import { usePortfolio } from "@/lib/store";

export type CertificateWithImage = Certificate & { hasImage: boolean };

/** Shown until a scan of the certificate is added to /public/certificates. */
function CertificatePlaceholder({ cert, large = false }: { cert: Certificate; large?: boolean }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#f3efe5] p-[8%] text-center text-[#1d1b18]">
      {/* Double rule border, like a printed certificate */}
      <span aria-hidden="true" className="absolute inset-[5%] border border-[#1d1b18]/25" />
      <span aria-hidden="true" className="absolute inset-[6.5%] border border-[#1d1b18]/12" />
      <p className={`tracking-[0.3em] text-[#1d1b18]/55 uppercase ${large ? "text-xs" : "text-[8px]"}`}>{cert.category}</p>
      <p className={`mt-[6%] font-serif leading-tight ${large ? "text-4xl sm:text-5xl" : "text-lg"}`}>{cert.title}</p>
      <p className={`mt-[5%] text-[#1d1b18]/65 ${large ? "text-sm" : "text-[9px]"}`}>{cert.issuer}</p>
      {/* Seal */}
      <span
        aria-hidden="true"
        className={`mt-[8%] grid place-items-center rounded-full border border-accent/60 font-mono text-accent ${large ? "size-20 text-sm" : "size-9 text-[8px]"}`}
      >
        {cert.year}
      </span>
    </div>
  );
}

export default function Certificates({ items }: { items: CertificateWithImage[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const cert = openIndex === null ? null : items[openIndex];

  // Open/close the native dialog (Esc, focus trap and focus return are built in) and pause page scrolling.
  const isOpen = openIndex !== null;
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

  const close = () => setOpenIndex(null);
  const step = (dir: 1 | -1) =>
    setOpenIndex((i) => (i === null ? i : (i + dir + items.length) % items.length));

  return (
    <>
      <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((c, i) => (
          <li key={c.id} data-reveal="">
            <button
              type="button"
              onClick={() => setOpenIndex(i)}
              aria-label={`View certificate: ${c.title}, ${c.issuer}, ${c.year}`}
              className="group block w-full text-left"
            >
              {/* Framed and matted, like a print on the wall */}
              <span className="gallery-frame block border-[6px] border-frame bg-mat p-[9%] shadow-[0_18px_40px_-22px_rgb(0_0_0/0.55)] transition duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1 group-hover:shadow-[0_28px_50px_-24px_rgb(0_0_0/0.6)]">
                <span className="relative block aspect-[1.414/1] overflow-hidden shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)]">
                  {c.hasImage ? (
                    <Image src={c.image} alt="" fill sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 90vw" className="object-cover" />
                  ) : (
                    <CertificatePlaceholder cert={c} />
                  )}
                </span>
              </span>
              <span className="mt-5 flex items-center gap-2 text-[10px] tracking-[0.22em] text-muted uppercase">
                <span aria-hidden="true" className="size-1 rounded-full bg-accent" />
                {c.category} · {c.year}
              </span>
              <span className="mt-2 block font-serif text-2xl leading-tight">{c.title}</span>
              <span className="mt-1 block text-sm text-muted">{c.issuer}</span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        aria-label={cert ? `${cert.title} — certificate` : "Certificate viewer"}
        onClose={close}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-bg/90 p-0 text-fg backdrop-blur-xl backdrop:bg-black/50 open:flex open:flex-col"
      >
        {cert && (
          <>
            <div className="flex items-center justify-between px-4 py-4 sm:px-8">
              <p className="font-mono text-[11px] tracking-[0.2em] text-muted">
                {String(openIndex! + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
              </p>
              <button
                type="button"
                onClick={close}
                aria-label="Close certificate"
                autoFocus
                className="grid size-10 place-items-center rounded-full border border-line transition-colors hover:bg-fg hover:text-bg"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-8 px-4 pb-8 sm:px-8">
              <div className="flex w-full max-w-5xl items-center gap-3 sm:gap-6">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous certificate"
                  className="grid size-10 shrink-0 place-items-center rounded-full border border-line transition-colors hover:bg-fg hover:text-bg"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>
                <div
                  key={cert.id}
                  className="gallery-frame caption-in relative aspect-[1.414/1] max-h-[68vh] w-full border-[8px] border-frame bg-mat shadow-[0_30px_80px_-30px_rgb(0_0_0/0.7)]"
                >
                  {cert.hasImage ? (
                    <Image src={cert.image} alt={`${cert.title}, ${cert.issuer}, ${cert.year}`} fill sizes="90vw" className="object-contain" />
                  ) : (
                    <CertificatePlaceholder cert={cert} large />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next certificate"
                  className="grid size-10 shrink-0 place-items-center rounded-full border border-line transition-colors hover:bg-fg hover:text-bg"
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </div>
              <div key={`${cert.id}-text`} className="caption-in text-center">
                <p className="text-[10px] tracking-[0.22em] text-muted uppercase">
                  {cert.category} · {cert.issuer} · {cert.year}
                </p>
                <h3 className="mt-2 font-serif text-3xl sm:text-4xl">{cert.title}</h3>
                {cert.note && <p className="mx-auto mt-3 max-w-lg text-sm text-muted">{cert.note}</p>}
                <p className="mt-4 hidden text-[11px] text-muted sm:block">← → to browse · Esc to close</p>
              </div>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
