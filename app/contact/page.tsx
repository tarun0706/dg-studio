import { Suspense } from "react";
import PageReveal from "@/components/PageReveal";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import InquiryFormFromParams, { InquiryForm } from "@/components/contact/InquiryForm";
import { pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Book a Shoot",
  description: "Book a wedding, pre-wedding, portrait, editorial or commercial shoot with DG Studio in Surat, or inquire about a print. Personal reply within 48 hours.",
  ...pageMeta(
    "/contact",
    "Book a Shoot — DG Studio, Surat",
    "Book a wedding, pre-wedding, portrait, editorial or commercial shoot with DG Studio in Surat, or inquire about a print.",
  ),
};

const meta = "text-[10px] tracking-[0.24em] text-muted uppercase";

export default function ContactPage() {
  return (
    <main className="mx-auto max-w-[1600px] px-4 pt-32 pb-24 sm:px-8 sm:pt-40">
      <div className="grid gap-16 lg:grid-cols-[1fr_1.1fr] lg:gap-24">
        <section aria-labelledby="contact-title" className="lg:sticky lg:top-32 lg:self-start">
          <p data-reveal="" className="inline-flex items-center gap-2.5 rounded-full border border-line px-4 py-2 text-[11px] tracking-[0.08em]">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-accent" />
            </span>
            Available for Commissions &amp; Travel
          </p>
          <h1 id="contact-title" data-reveal="mask" className="mt-8 font-serif text-6xl leading-[0.92] sm:text-8xl">
            Let&apos;s Create
            <br />
            <span className="text-muted italic">Together.</span>
          </h1>
          <p data-reveal="" className="mt-8 max-w-md text-lg leading-relaxed text-muted">
            Weddings, portraits, editorial stories, brand work and fine-art prints. Share a little about your
            idea — every inquiry gets a personal reply.
          </p>

          <dl data-reveal="" className="mt-12 grid max-w-md gap-6 border-t border-line pt-8 sm:grid-cols-2">
            <div>
              <dt className={meta}>Studio</dt>
              <dd className="mt-2 text-sm">{site.location}</dd>
            </div>
            <div>
              <dt className={meta}>Email</dt>
              <dd className="mt-2 text-sm">
                <a href={`mailto:${site.email}`} className="underline-offset-4 hover:underline">
                  {site.email}
                </a>
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className={meta}>Elsewhere</dt>
              <dd className="mt-3 flex flex-wrap gap-2">
                {site.socials
                  .filter((s) => s.label !== "Email")
                  .map((s) => (
                    <a
                      key={s.label}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-xs transition-colors hover:border-fg"
                    >
                      {s.label}
                      <ArrowUpRight className="size-3 text-muted transition-colors group-hover:text-fg" aria-hidden="true" />
                    </a>
                  ))}
              </dd>
            </div>
          </dl>
        </section>

        <section aria-label="Inquiry form" data-reveal="" className="min-w-0 bg-surface/40 p-6 sm:p-10 lg:p-12">
          {/* The URL (?type=&work=) is only known in the browser; the plain form is prerendered meanwhile. */}
          <Suspense fallback={<InquiryForm />}>
            <InquiryFormFromParams />
          </Suspense>
        </section>
      </div>
      <PageReveal />
    </main>
  );
}
