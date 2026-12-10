import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { navLinks, site } from "@/lib/site";
import SoundToggle from "./SoundToggle";

const MODEL_URL = "https://sketchfab.com/3d-models/canon-eos-5d-mark-iv-33001ed6f05042d89ac8690ffaaed0a4";
const AUTHOR_URL = "https://sketchfab.com/ocbsketch";
const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";

const heading = "mb-4 text-[10px] tracking-[0.24em] text-muted uppercase";
const link = "group inline-flex items-center gap-1.5 text-sm transition-colors hover:text-fg";

export default function Footer() {
  return (
    <footer className="relative z-10 border-t border-line bg-bg">
      <div className="mx-auto max-w-[1600px] px-4 pt-20 pb-8 sm:px-8 sm:pt-28">
        <div className="grid gap-14 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p className={heading}>Shoots, commissions &amp; prints</p>
            <p data-reveal="mask" className="font-serif text-5xl leading-[0.95] sm:text-7xl lg:text-8xl">
              Let&apos;s make
              <br />
              <span className="text-muted italic">something quiet.</span>
            </p>
            <Link
              href="/contact"
              className="mt-10 inline-flex items-center gap-2 rounded-full bg-fg px-6 py-3 text-xs tracking-[0.12em] text-bg uppercase transition-colors duration-300 hover:bg-accent hover:text-white"
            >
              Book a shoot
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div data-reveal="" className="grid grid-cols-2 gap-10 text-muted sm:grid-cols-3 lg:pt-8">
            <nav aria-label="Footer">
              <p className={heading}>Navigate</p>
              <ul className="space-y-2.5">
                {navLinks.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className={link}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div>
              <p className={heading}>Elsewhere</p>
              <ul className="space-y-2.5">
                {site.socials.map((s) => (
                  <li key={s.label}>
                    <a
                      href={s.href}
                      className={link}
                      {...(s.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    >
                      {s.label}
                      <ArrowUpRight
                        className="size-3 opacity-0 transition-opacity group-hover:opacity-100"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className={heading}>Studio</p>
              <p className="text-sm">{site.location}</p>
              <a href={`mailto:${site.email}`} className={`${link} mt-2.5`}>
                {site.email}
              </a>
              <p className="mt-4 flex items-center gap-2 text-xs">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
                Booking 2027 commissions
              </p>
            </div>
          </div>
        </div>

        <div className="mt-20 flex flex-col gap-3 border-t border-line pt-6 text-[11px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <p>© 2026 {site.name}. All images © the artist.</p>
            <SoundToggle />
          </div>
          {/* Required attribution for the CC BY 4.0 camera model used in the homepage hero */}
          <p>
            3D Camera Model:{" "}
            <a href={MODEL_URL} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-fg hover:underline">
              Canon EOS 5D Mark IV
            </a>{" "}
            by{" "}
            <a href={AUTHOR_URL} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-fg hover:underline">
              RAW
            </a>{" "}
            (
            <a href={LICENSE_URL} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-fg hover:underline">
              CC Attribution
            </a>
            )
          </p>
        </div>
      </div>
    </footer>
  );
}
