"use client";

import { useSlider } from "./useSlider";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { navLinks } from "@/lib/site";
import CategorySwitch from "./CategorySwitch";
import ThemeToggle from "./ThemeToggle";
import SoundToggle from "./SoundToggle";

export default function Header() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);
  // The Photography | Wedding switch drives the homepage exhibition.
  const isHome = pathname === "/";
  const { track: navTrack, indicator: navDot } = useSlider<HTMLUListElement, HTMLSpanElement>(pathname, "dot");

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header data-site-header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 rounded-full border border-line bg-bg/55 pr-2 pl-5 shadow-[0_8px_30px_rgb(0_0_0/0.08)] backdrop-blur-xl backdrop-saturate-150 transition-colors duration-500">
        <Link href="/" onClick={close} className="flex items-baseline gap-2 whitespace-nowrap" aria-label="DG Studio — home">
          <span className="font-serif text-2xl leading-none">
            DG
            <span aria-hidden="true" className="ml-0.5 inline-block size-1.5 rounded-full bg-accent" />
          </span>
          <span className="hidden text-[11px] tracking-[0.2em] text-muted uppercase md:inline">Studio</span>
        </Link>
        {isHome && (
          <div className="mr-auto ml-2 hidden border-l border-line pl-4 lg:block">
            <CategorySwitch />
          </div>
        )}

        <nav aria-label="Primary" className="flex items-center gap-2 sm:gap-4">
          <ul ref={navTrack} className="relative hidden items-center gap-5 lg:flex">
            <span ref={navDot} aria-hidden="true" className="slide-dot size-1 rounded-full bg-accent" />
            {navLinks.map((link) => {
              const current = pathname === link.href;
              return (
                <li key={link.href} data-active={current}>
                  <Link
                    href={link.href}
                    aria-current={current ? "page" : undefined}
                    className={`relative text-xs tracking-[0.14em] uppercase transition-colors hover:text-fg ${current ? "text-fg" : "text-muted"}`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="hidden items-center gap-2 sm:flex">
            <SoundToggle />
            <ThemeToggle />
          </div>
          <Link
            href="/contact"
            onClick={close}
            className="hidden items-center gap-1.5 rounded-full bg-fg px-4 py-2 text-xs tracking-[0.1em] text-bg uppercase transition-colors duration-300 hover:bg-accent hover:text-white sm:flex"
          >
            Book a shoot
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="grid size-9 place-items-center rounded-full border border-line transition-colors hover:bg-fg hover:text-bg lg:hidden"
          >
            {menuOpen ? <X className="size-4" aria-hidden="true" /> : <Menu className="size-4" aria-hidden="true" />}
          </button>
        </nav>
      </div>

      {/* Small screens: everything folds into a drawer under the bar. */}
      {menuOpen && (
        <div
          id="mobile-menu"
          data-lenis-prevent
          className="caption-in mx-auto mt-2 max-h-[calc(100svh-6rem)] max-w-[1600px] overflow-y-auto rounded-3xl border border-line bg-bg/97 p-2 shadow-[0_18px_50px_rgb(0_0_0/0.35)] backdrop-blur-2xl lg:hidden"
        >
          <ul>
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={close}
                  aria-current={pathname === link.href ? "page" : undefined}
                  className="flex items-center justify-between rounded-2xl px-4 py-3 font-serif text-2xl transition-colors hover:bg-surface"
                >
                  {link.label}
                  {pathname === link.href && <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-3 border-t border-line px-2 pt-3 pb-1">
            {isHome ? <CategorySwitch /> : <span />}
            <div className="flex items-center gap-2 text-[10px] tracking-[0.16em] text-muted uppercase sm:hidden">
              Sound
              <SoundToggle />
              <span className="ml-2">Theme</span>
              <ThemeToggle />
            </div>
          </div>
          <Link
            href="/contact"
            onClick={close}
            className="mt-2 flex items-center justify-center gap-1.5 rounded-full bg-fg px-4 py-3 text-xs tracking-[0.12em] text-bg uppercase sm:hidden"
          >
            Book a shoot
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}
    </header>
  );
}
