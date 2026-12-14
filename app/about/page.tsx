import { existsSync } from "node:fs";
import PageReveal from "@/components/PageReveal";
import path from "node:path";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Certificates from "@/components/about/Certificates";
import { certificates } from "@/data/certificates";
import { pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About Dharmesh Gudala",
  description: "Dharmesh Gudala, the photographer behind DG Studio in Surat — portrait, editorial, street and wedding photography, exhibitions and awards.",
  ...pageMeta(
    "/about",
    "About Dharmesh Gudala — DG Studio, Surat",
    "Dharmesh Gudala, the photographer behind DG Studio in Surat — portrait, editorial, street and wedding photography, exhibitions and awards.",
  ),
};

const stats = [
  { value: "07+", label: "Years behind the lens" },
  { value: "30+", label: "Exhibitions" },
  { value: "14", label: "Awards" },
];

const cameraBag = ["Canon EOS 5D Mark IV", "EF 50mm f/1.4", "EF 24–70mm f/2.8", "Oil & Mixed Media"];

export default function AboutPage() {
  // Use a real scan when one has been added to /public; otherwise the card draws a placeholder.
  const items = certificates.map((c) => ({
    ...c,
    hasImage: existsSync(path.join(process.cwd(), "public", c.image)),
  }));

  return (
    <main className="mx-auto max-w-[1600px] px-4 pt-32 pb-24 sm:px-8 sm:pt-40">
      {/* The artist */}
      <section aria-labelledby="about-title" className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <figure className="lg:sticky lg:top-32 lg:self-start">
          <div data-reveal="photo" className="relative aspect-[3/4] overflow-hidden border border-line bg-surface">
            <Image
              src="/about/portrait.webp"
              alt={`${site.artist}, photographer, seated in warm studio light`}
              fill
              priority
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
            />
            <span className="absolute top-4 left-4 flex items-center gap-2 rounded-full bg-black/35 px-3 py-1.5 text-[10px] tracking-[0.22em] text-white/80 uppercase">
              <span className="size-1.5 rounded-full bg-accent" />
              Portrait
            </span>
          </div>
          <figcaption data-reveal="" className="mt-3 flex justify-between gap-4 text-[11px] tracking-[0.14em] text-muted uppercase">
            <span>{site.artist}</span>
            <span className="text-right font-mono">{site.location}</span>
          </figcaption>
        </figure>

        <div className="lg:pt-6">
          <p data-reveal="" className="flex items-center gap-2 text-[10px] tracking-[0.24em] text-muted uppercase">
            <span className="size-1.5 rounded-full bg-accent" />
            About the artist
          </p>
          <h1 id="about-title" data-reveal="mask" className="mt-5 font-serif text-5xl leading-[0.95] sm:text-7xl xl:text-8xl">
            Light, patience,
            <br />
            <span className="text-muted italic">and the space between.</span>
          </h1>

          <div data-reveal="" className="mt-10 max-w-xl space-y-5 text-base leading-relaxed text-muted sm:text-lg">
            <p>
              {site.artist} is a photographer based in Surat, working between editorial assignments, quiet portraits, the street and weddings. The
              work is slow on purpose: waiting for weather, for a gesture, for a room to settle.
            </p>
            <p>
              At weddings the same patience holds: staying out of the way, reading the room, and keeping the small,
              unrepeatable moments of the day exactly as they happened.
            </p>
          </div>

          <dl data-reveal="" className="mt-12 grid max-w-xl grid-cols-3 border-y border-line">
            {stats.map((s, i) => (
              <div key={s.label} className={`py-6 ${i > 0 ? "border-l border-line pl-5 sm:pl-8" : ""}`}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-serif text-4xl leading-none sm:text-5xl">{s.value}</dd>
                <dd aria-hidden="true" className="mt-2 text-[10px] tracking-[0.18em] text-muted uppercase">
                  {s.label}
                </dd>
              </div>
            ))}
          </dl>

          <div data-reveal="" className="mt-12">
            <h2 className="text-[10px] tracking-[0.24em] text-muted uppercase">In the camera bag</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {cameraBag.map((item) => (
                <li key={item} className="rounded-full border border-line px-4 py-2 text-xs tracking-[0.06em]">
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <p className="mt-10 text-sm text-muted">
            Follow the work on{" "}
            <a
              href={site.instagram.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-fg underline-offset-4 hover:underline"
            >
              Instagram {site.instagram.handle}
            </a>
          </p>

          <Link
            href="/contact"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-fg px-6 py-3 text-xs tracking-[0.12em] text-bg uppercase transition-colors duration-300 hover:bg-accent hover:text-white"
          >
            Work together
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Honours */}
      <section aria-labelledby="honors-title" className="mt-32 sm:mt-44">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6 border-b border-line pb-6">
          <h2 id="honors-title" data-reveal="mask" className="font-serif text-4xl leading-none sm:text-6xl">
            Honors, Exhibitions
            <span className="text-muted italic"> &amp; Certificates</span>
          </h2>
          <p className="font-mono text-[11px] tracking-[0.2em] text-muted">{String(items.length).padStart(2, "0")} RECORDS</p>
        </div>
        <Certificates items={items} />
      </section>
      <PageReveal />
    </main>
  );
}
